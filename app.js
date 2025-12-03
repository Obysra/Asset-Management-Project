  const express = require('express');
  const { sql, poolPromise } = require('./db');
  const app = express();
  const port = 3010;
  const path = require('path');
  const bcrypt = require('bcrypt');
  const saltRounds = 10;
  const fs = require("fs");
  const fileUpload = require("express-fileupload");
  const xlsx = require("xlsx");
  const ExcelJS = require("exceljs");
  const cookieParser = require("cookie-parser");
  app.use(cookieParser());
  app.use(fileUpload());
  app.use(express.json());
  app.use((req, res, next) => {
    if (req.url.endsWith(".html")) {
      return next();
    }
    express.static(path.join(__dirname, "public"))(req, res, next);
  });
  app.use("/data", express.static(path.join(__dirname, "public", "data")));
  function htmlSayfaKoru(gerekliRoller, dosyaAdi) {
  return (req, res) => {
    try {
      const cookie = req.cookies.auth;
      if (!cookie) return res.status(401).redirect("/login.html");
      const decoded = decodeURIComponent(cookie);
      const { rol, username } = JSON.parse(decoded);
      if (!rol || !username || !gerekliRoller.includes(rol)) {
        return res.status(403).redirect("/login.html");
      }
      return res.sendFile(path.join(__dirname, "public", dosyaAdi));
    } catch (err) {
      console.error("🔒 Cookie okuma hatası:", err);
      return res.status(403).redirect("/login.html");
    }
  };
}
  app.get("/transfer-log.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "transfer-log.html"));
  app.get("/kullanici-ekle.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "kullanici-ekle.html"));
  app.get("/kullanici-sil.html", htmlSayfaKoru(["mudur"], "kullanici-sil.html"));
  app.get("/toplu-ekle.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "toplu-ekle.html"));
  app.get("/demirbas-ekle.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "demirbas-ekle.html"));
  app.get("/add-assets.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "add-assets.html"));
  app.get("/demirbas-guncelle.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "demirbas-guncelle.html"));
  app.get("/transfer.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "transfer.html"));
  app.get("/grafik.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "grafik.html"));
  app.get("/charts.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "charts.html"));
  app.get("/ayarlar.html", htmlSayfaKoru(["mudur", "mudurYardimcisi","personel"], "ayarlar.html"));
  app.get("/sifre-degistir.html", htmlSayfaKoru(["mudur", "mudurYardimcisi","personel"], "sifre-degistir.html"));
  app.get("/toplu-veri.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "toplu-veri.html"));
  app.get("/veri-tanimla.html", htmlSayfaKoru(["mudur", "mudurYardimcisi"], "veri-tanimla.html"));
  app.get("/form.html", (req, res) => {
  const cookie = req.cookies.auth;
  if (!cookie) return res.redirect("/login.html");
  try {
    const decoded = decodeURIComponent(cookie);
    const { username, rol } = JSON.parse(decoded);
    if (!username || !rol) return res.redirect("/login.html");
    res.sendFile(path.join(__dirname, "public", "form.html"));
  } catch (err) {
    console.error("🍪 Cookie parse hatası:", err);
    return res.redirect("/login.html");
  }
});
app.get("/", (req, res) => {
  res.redirect("/login.html");
});
app.get("/qr.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "qr.html"));
});
  app.get("/login.html", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "login.html"));
  });
  app.get("/logout", (req, res) => {
    res.clearCookie("auth");
    res.redirect("/login.html");
  });
  app.get("/kullanicilar", async (req, res) => {
  const firmaId = parseInt(req.query.firmaId);
  if (!firmaId) {
    return res.status(400).send("FirmaId gerekli");
  }
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("FirmaId", sql.Int, firmaId)
      .query("SELECT KullaniciAdi FROM Kullanicilar WHERE FirmaId = @FirmaId");
    res.json(result.recordset);
  } catch (err) {
    res.status(500).send("❌ Kullanıcı listeleme hatası: " + err.message);
  }
});
app.get('/demirbaslar', async (req, res) => {
  const firmaId = parseInt(req.query.firmaId);
  const { username, rol, kategori, alimTarihi, sehir, durum, departman } = req.query;
  try {
    const pool = await poolPromise;
    let query = `
SELECT 
  d.Id, d.Ad, d.Kategori, d.Fiyat, d.AlimTarihi, d.VerilisTarihi,
  d.ZimmetliKisi, d.Sehir, d.Ilce, d.SeriNo, d.GarantiSuresi,
  d.KullanimOmru, d.AmortismanBedeli, d.Durum, d.Lokasyon, d.Departman,
  fk.AnaKategoriEN + ' / ' + fk.AltKategoriEN AS KategoriEN,
  fd.DepartmanEN
FROM Demirbaslar d
LEFT JOIN (
  SELECT FirmaId, AnaKategori, AltKategori, AnaKategoriEN, AltKategoriEN,
         LOWER(AnaKategori + ' / ' + AltKategori) AS FullKategori
  FROM FirmaKategoriler
) fk ON fk.FirmaId = d.FirmaId AND LOWER(d.Kategori) = fk.FullKategori
LEFT JOIN (
  SELECT FirmaId, DepartmanAdi, DepartmanEN,
         LOWER(DepartmanAdi) AS DepartmanKey
  FROM FirmaDepartmanlar
) fd ON fd.FirmaId = d.FirmaId AND LOWER(d.Departman) = fd.DepartmanKey
WHERE d.FirmaId = @firmaId

    `;
    const request = pool.request();
    if (firmaId) {
      query += " AND d.FirmaId = @firmaId";
      request.input("firmaId", sql.Int, firmaId);
    }
    if (rol === 'personel') {
      query += " AND d.ZimmetliKisi = @username";
      request.input("username", sql.NVarChar, username);
    }
if (kategori) {
  query += " AND (d.Kategori = @kategori OR fk.AnaKategoriEN + ' / ' + fk.AltKategoriEN = @kategori)";
  request.input("kategori", sql.NVarChar, kategori);
}

    if (alimTarihi) {
      query += " AND YEAR(d.AlimTarihi) = @alimTarihi";
      request.input("alimTarihi", sql.Int, parseInt(alimTarihi));
    }
    if (sehir) {
      query += " AND d.Sehir = @sehir";
      request.input("sehir", sql.NVarChar, sehir);
    }
    if (durum) {
      query += " AND d.Durum = @durum";
      request.input("durum", sql.NVarChar, durum);
    }
if (departman) {
  query += " AND (d.Departman = @departman OR fd.DepartmanEN = @departman)";
  request.input("departman", sql.NVarChar, departman);
}


    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Listeleme hatası:", err);
res.status(500).json({ hata: "Listeleme hatası", detay: err.message });
  }
});
 app.get('/ayarlar/:username', async (req, res) => {
  const username = req.params.username;
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("username", sql.NVarChar, username)
      .query("SELECT * FROM KullaniciAyarlar WHERE Username = @username");
    if (result.recordset.length > 0) {
      res.json(result.recordset[0]);
    } else {
    res.json({});    }
  } catch (err) {
    console.error("❌ Ayar getirme hatası:", err);
    res.sendStatus(500);
  }
});
app.get("/kategoriler", async (req, res) => {
  const firmaId = parseInt(req.query.firmaId);
  const dil = req.query.dil || "tr";

  if (!firmaId) return res.status(400).send("FirmaId gerekli");
  try {
    const pool = await poolPromise;
    const orderBy = dil === "en"
      ? "ORDER BY AnaKategoriEN ASC, AltKategoriEN ASC"
      : "ORDER BY AnaKategori ASC, AltKategori ASC";

    const result = await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .query(`
        SELECT AnaKategori, AltKategori, AnaKategoriEN, AltKategoriEN
        FROM FirmaKategoriler
        WHERE FirmaId = @firmaId
        ${orderBy}
      `);
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Kategori hatası:", err);
    res.status(500).send("Sunucu hatası");
  }
});
  app.get('/demirbaslar/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const pool = await poolPromise;
      const result = await pool.request()
        .input('Id', sql.Int, id)
        .query('SELECT * FROM Demirbaslar WHERE Id = @Id');
      if (result.recordset.length === 0) {
        return res.status(404).send('Demirbaş bulunamadı.');
      }
      res.json(result.recordset[0]);
    } catch (err) {
      console.error('❌ Tekil demirbaş çekme hatası:', err);
      res.status(500).send('Sunucu hatası.');
    }
  });
  app.get("/qr/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const pool = await poolPromise;
      const result = await pool.request()
        .input("Id", sql.Int, id)
        .query("SELECT * FROM Demirbaslar WHERE Id = @Id");
      if (result.recordset.length === 0) {
        return res.status(404).json({ hata: "Demirbaş bulunamadı" });
      }
      res.json(result.recordset[0]);
    } catch (err) {
      console.error("❌ QR veri çekme hatası:", err);
      res.status(500).json({ hata: "Sunucu hatası" });
    }
  });
 app.post('/demirbaslar', async (req, res) => {
  console.log("📥 Gelen veri:", req.body);
  const { Ad, Kategori, Fiyat, AlimTarihi, VerilisTarihi, ZimmetliKisi, Sehir, Ilce, GarantiSuresi, KullanimOmru, Durum, Lokasyon, Departman  } = req.body;
  const [AnaKategori, AltKategori] = Kategori.split(" / ");
  const fiyatDegeri = typeof Fiyat === "string"
  ? parseFloat(Fiyat.replace(/\./g, "").replace(/,/g, "."))
  : parseFloat(Fiyat) || 0;
  const amortisman = Fiyat && KullanimOmru ? (Fiyat / KullanimOmru).toFixed(2) : null;
  let firmaId = null;
  try {
    const auth = req.cookies.auth;
    const decoded = decodeURIComponent(auth);
    const parsed = JSON.parse(decoded);
    firmaId = parsed.firmaId;
  } catch (e) {
    console.error("❌ FirmaId alınamadı:", e);
    return res.status(400).send("Firma bilgisi alınamadı.");
  }
  try {
    const pool = await poolPromise;
    let prefix = "";
    let altKategoriKodlari = {
      "mouse": "MOU",
      "monitör": "MON",
      "laptop": "LAP",
      "kulaklık": "KUL",
      "powerbank": "POW",
      "cep telefonu": "CEP",
      "hoparlör": "HOP",
      "tablet": "TAB",
      "klavye": "KLA",
      "yazıcı": "YAZ",
      "masa lambası": "MLA",
      "sandalye": "SAN",
      "çalışma masası": "CSA"
    };
    if (AnaKategori.toLowerCase() === "elektronik") prefix = "E-";
    else if (AnaKategori.toLowerCase() === "mobilya") prefix = "M-";
    const altKod = altKategoriKodlari[AltKategori.toLowerCase()] || "XXX";
    const result = await pool.request()
      .input('Prefix', sql.NVarChar, prefix + altKod + '-%')
      .query(`
        SELECT TOP 1 SeriNo 
        FROM Demirbaslar 
        WHERE SeriNo LIKE @Prefix
        ORDER BY Id DESC
      `);
    let sayac = 1;
    if (result.recordset.length > 0) {
      const sonSeriNo = result.recordset[0].SeriNo;
      const numaraKismi = parseInt(sonSeriNo.split('-')[2]);
      sayac = numaraKismi + 1;
    }
    const yeniSeriNo = `${prefix}${altKod}-${sayac.toString().padStart(4, '0')}`;
    console.log("🔢 Yeni SeriNo:", yeniSeriNo);
    await pool.request()
      .input('Ad', sql.NVarChar(400), Ad)
      .input('Kategori', sql.NVarChar(400), Kategori)
      .input('Fiyat', sql.Decimal(10, 2), fiyatDegeri)
      .input('AlimTarihi', sql.Date, AlimTarihi || null)
      .input('VerilisTarihi', sql.Date, VerilisTarihi ? VerilisTarihi : null)
      .input('ZimmetliKisi', sql.NVarChar(400), ZimmetliKisi)
      .input('Sehir', sql.NVarChar(400), Sehir)
      .input('Ilce', sql.NVarChar(400), Ilce)
      .input('SeriNo', sql.NVarChar(100), yeniSeriNo)
      .input('GarantiSuresi', sql.Int, GarantiSuresi)
      .input('KullanimOmru', sql.Int, KullanimOmru)
      .input('AmortismanBedeli', sql.Decimal(10, 2), amortisman)
      .input('Durum', sql.NVarChar(100), Durum)
      .input('Lokasyon', sql.NVarChar(400), Lokasyon)
      .input('Departman', sql.NVarChar(100), Departman)
      .input('FirmaId', sql.Int, firmaId) // FirmaId eklendi
      .query(`
        INSERT INTO Demirbaslar (Ad, Kategori, AlimTarihi, VerilisTarihi, ZimmetliKisi, Sehir, Ilce, Fiyat,
                                SeriNo, GarantiSuresi, KullanimOmru, AmortismanBedeli, Durum, Lokasyon, Departman, FirmaId)
        VALUES (@Ad, @Kategori, @AlimTarihi, @VerilisTarihi, @ZimmetliKisi, @Sehir, @Ilce, @Fiyat, 
                @SeriNo, @GarantiSuresi, @KullanimOmru, @AmortismanBedeli, @Durum, @Lokasyon, @Departman, @FirmaId)
      `);
    res.status(201).send('✅ Demirbaş eklendi!');
  } catch (err) {
    console.error('❌ MSSQL hata:', err);
    res.status(500).send('❌ MSSQL hata: ' + err.message);
  }
});
app.post("/kategori-ekle", async (req, res) => {
  const { firmaId, anaKategori, altKategori } = req.body;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .input("ana", sql.NVarChar, anaKategori)
      .input("alt", sql.NVarChar, altKategori)
      .query("INSERT INTO FirmaKategoriler (FirmaId, AnaKategori, AltKategori) VALUES (@firmaId, @ana, @alt)");
    res.sendStatus(200);
  } catch (err) {
    console.error("Kategori ekleme hatası:", err);
    res.sendStatus(500);
  }
});
app.post("/veri/toplu-ekle", async (req, res) => {
  try {
    const firmaId = req.body.firmaId || req.query.firmaId;
    if (!firmaId) return res.status(400).send("FirmaId gerekli");
    if (!req.files || !req.files.dosya) {
      return res.status(400).send("Dosya yüklenmedi");
    }
    const workbook = xlsx.read(req.files.dosya.data, { type: "buffer" });
    const sayfalar = workbook.SheetNames;
    const sheetVeri = sayfalar.map(ad => ({
      ad,
      veri: xlsx.utils.sheet_to_json(workbook.Sheets[ad])
    }));
    const pool = await poolPromise;
    let toplamEkleme = 0;
    for (const { veri } of sheetVeri) {
      for (const satir of veri) {
        const ana = satir["AnaKategori"] || satir["anaKategori"];
        const alt = satir["AltKategori"] || satir["altKategori"];
        const sehir = satir["Sehir"] || satir["şehir"];
        const ilce = satir["Ilce"] || satir["ilçe"];
        const dep = satir["Departman"] || satir["departman"];
        if (ana && alt) {
          const result = await pool.request()
            .input("firmaId", sql.Int, firmaId)
            .input("ana", sql.NVarChar, ana)
            .input("alt", sql.NVarChar, alt)
            .query(`IF NOT EXISTS (
                      SELECT 1 FROM Kategoriler
                      WHERE FirmaId = @firmaId AND AnaKategori = @ana AND AltKategori = @alt
                    )
                    INSERT INTO Kategoriler (FirmaId, AnaKategori, AltKategori)
                    VALUES (@firmaId, @ana, @alt)`);
          if (result.rowsAffected[0]) toplamEkleme++;
        }
        if (sehir && ilce) {
          const result = await pool.request()
            .input("firmaId", sql.Int, firmaId)
            .input("sehir", sql.NVarChar, sehir)
            .input("ilce", sql.NVarChar, ilce)
            .query(`IF NOT EXISTS (
                      SELECT 1 FROM Sehirler
                      WHERE FirmaId = @firmaId AND Sehir = @sehir AND Ilce = @ilce
                    )
                    INSERT INTO Sehirler (FirmaId, Sehir, Ilce)
                    VALUES (@firmaId, @sehir, @ilce)`);
          if (result.rowsAffected[0]) toplamEkleme++;
        }
        if (dep) {
          const result = await pool.request()
            .input("firmaId", sql.Int, firmaId)
            .input("dep", sql.NVarChar, dep)
            .query(`IF NOT EXISTS (
                      SELECT 1 FROM Departmanlar
                      WHERE FirmaId = @firmaId AND DepartmanAdi = @dep
                    )
                    INSERT INTO Departmanlar (FirmaId, DepartmanAdi)
                    VALUES (@firmaId, @dep)`);
          if (result.rowsAffected[0]) toplamEkleme++;
        }
      }
    }
    res.send(`✅ Toplam ${toplamEkleme} yeni veri başarıyla eklendi.`);

  } catch (err) {
    console.error("❌ Toplu veri ekleme hatası:", err);
    res.status(500).send("Sunucu hatası: " + err.message);
  }
});
app.get("/ilceler", async (req, res) => {
  const { sehir, firmaId } = req.query;
  if (!sehir || !firmaId) {
    return res.status(400).send("Sehir ve FirmaId gerekli");
  }
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .input("sehir", sql.NVarChar, sehir)
      .query("SELECT Ilce FROM FirmaSehirler WHERE FirmaId = @firmaId AND Sehir = @sehir");
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ İlçe çekme hatası:", err);
    res.status(500).send("❌ İlçe verileri alınamadı");
  }
});

app.post("/sehir-ekle", async (req, res) => {
  const { firmaId, sehir, ilce } = req.body;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .input("sehir", sql.NVarChar, sehir)
      .input("ilce", sql.NVarChar, ilce)
      .query("INSERT INTO FirmaSehirler (FirmaId, Sehir, Ilce) VALUES (@firmaId, @sehir, @ilce)");
    res.sendStatus(200);
  } catch (err) {
    console.error("Şehir/ilçe ekleme hatası:", err);
    res.sendStatus(500);
  }
});
app.post("/departman-ekle", async (req, res) => {
  const { firmaId, departman } = req.body;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .input("departman", sql.NVarChar, departman)
      .query("INSERT INTO FirmaDepartmanlar (FirmaId, DepartmanAdi) VALUES (@firmaId, @departman)");
    res.sendStatus(200);
  } catch (err) {
    console.error("Departman ekleme hatası:", err);
    res.sendStatus(500);
  }
});
  app.post('/ayarlar', async (req, res) => {
  const {
    username,
    tema,
    dil,
    bildirim,
    oturum,
    sesBildirim,
    fontSize,
    tarihFormati
  } = req.body;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input("Username", sql.NVarChar, username)
      .input("Tema", sql.Bit, tema)
      .input("Dil", sql.NVarChar, dil)
      .input("Bildirim", sql.Bit, bildirim)
      .input("OturumSuresi", sql.Int, oturum)
      .input("SesBildirim", sql.Bit, sesBildirim)
      .input("FontSize", sql.NVarChar, fontSize)
      .input("TarihFormati", sql.NVarChar, tarihFormati)
      .query(`
        MERGE KullaniciAyarlar AS hedef
        USING (SELECT LOWER(@Username) AS Username) AS kaynak
        ON LOWER(hedef.Username) = kaynak.Username
        WHEN MATCHED THEN
          UPDATE SET Tema = @Tema, Dil = @Dil, Bildirim = @Bildirim,
                     OturumSuresi = @OturumSuresi, SesBildirim = @SesBildirim,
                     FontSize = @FontSize, TarihFormati = @TarihFormati
        WHEN NOT MATCHED THEN
          INSERT (Username, Tema, Dil, Bildirim, OturumSuresi, SesBildirim, FontSize, TarihFormati)
          VALUES (@Username, @Tema, @Dil, @Bildirim, @OturumSuresi, @SesBildirim, @FontSize, @TarihFormati);
      `);
    res.sendStatus(200);
  } catch (err) {
    console.error("❌ Ayar kaydetme hatası:", err);
    res.sendStatus(500);
  }
});
  app.post('/transfer', async (req, res) => {
    const { demirbasId, yeniZimmetli } = req.body;
    try {
      const pool = await poolPromise;
      const result = await pool.request()
        .input('Id', sql.Int, demirbasId)
        .input('ZimmetliKisi', sql.NVarChar, yeniZimmetli)
        .query(`
          UPDATE Demirbaslar 
          SET ZimmetliKisi = @ZimmetliKisi 
          WHERE Id = @Id
        `);
    } catch (err) {
      console.error("❌ Transfer hatası:", err);
      res.status(500).send("❌ Transfer hatası: " + err.message);
    }
  });
  app.delete('/demirbaslar/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const pool = await poolPromise;
      const result = await pool.request()
        .input('Id', sql.Int, id)
        .query('DELETE FROM Demirbaslar WHERE Id = @Id');
      if (result.rowsAffected[0] > 0) {
        res.send(`✅ Id ${id} numaralı demirbaş silindi.`);
      } else {
        res.status(404).send(`❌ Id ${id} numaralı demirbaş bulunamadı.`);
      }
    } catch (err) {
      console.error('❌ Silme hatası:', err);
      res.status(500).send('❌ Silme hatası: ' + err.message);
    }
  });
  app.delete("/kullanicilar/:kullaniciAdi", async (req, res) => {
    const { kullaniciAdi } = req.params;
    try {
      const pool = await poolPromise;
      const result = await pool.request()
        .input("KullaniciAdi", sql.NVarChar, kullaniciAdi)
        .query("DELETE FROM Kullanicilar WHERE KullaniciAdi = @KullaniciAdi");

      if (result.rowsAffected[0] > 0) {
        res.send("Silindi");
      } else {
        res.status(404).send("Kullanıcı bulunamadı");
      }
    } catch (err) {
      console.error("Kullanıcı silme hatası:", err);
      res.status(500).send("Sunucu hatası");
    }
  });
  app.put('/demirbaslar/:id', async (req, res) => {
    const { Ad, Kategori, Fiyat, AlimTarihi, VerilisTarihi, ZimmetliKisi, Sehir, Ilce, GarantiSuresi, KullanimOmru, Durum, Lokasyon, Departman} = req.body;
    const { id } = req.params;
     const fiyatDegeri = typeof Fiyat === "string"
    ? parseFloat(Fiyat.replace(/\./g, "").replace(/,/g, "."))
    : parseFloat(Fiyat) || 0;
    const amortisman = fiyatDegeri && KullanimOmru ? (fiyatDegeri / KullanimOmru).toFixed(2) : null;
    try {
      const pool = await poolPromise;
      const result = await pool.request()
        .input('Id', sql.Int, id)
        .input('Ad', sql.NVarChar, Ad)
        .input('Kategori', sql.NVarChar, Kategori)
        .input('Fiyat', sql.Decimal(10, 2), fiyatDegeri)
        .input('AlimTarihi', sql.Date, AlimTarihi || null)
        .input('VerilisTarihi', sql.Date, VerilisTarihi || null)
        .input('ZimmetliKisi', sql.NVarChar, ZimmetliKisi)
        .input('Sehir', sql.NVarChar, Sehir)
        .input('Ilce', sql.NVarChar, Ilce)
        .input('GarantiSuresi', sql.Int, GarantiSuresi || null)
        .input('KullanimOmru', sql.Int, KullanimOmru || null)
        .input('AmortismanBedeli', sql.Decimal(10, 2), amortisman)
        .input('Durum', sql.NVarChar, Durum)
        .input('Lokasyon', sql.NVarChar(400), Lokasyon)
        .input('Departman', sql.NVarChar(100), Departman)
        .query(`
          UPDATE Demirbaslar
          SET Ad = @Ad,
              Kategori = @Kategori,
              Fiyat = @Fiyat,
              AlimTarihi = @AlimTarihi,
              VerilisTarihi = @VerilisTarihi,
              ZimmetliKisi = @ZimmetliKisi,
              Sehir = @Sehir,
              Ilce = @Ilce,
              GarantiSuresi = @GarantiSuresi,
              KullanimOmru = @KullanimOmru,
              AmortismanBedeli = @AmortismanBedeli,
              Durum = @Durum,
              Lokasyon = @Lokasyon,
              Departman = @Departman
          WHERE Id = @Id
        `);
      if (result.rowsAffected[0] > 0) {
        res.send(`✅ ID ${id} numaralı demirbaş başarıyla güncellendi.`);
      } else {
        res.status(404).send(`❌ ID ${id} numaralı demirbaş bulunamadı.`);
      }
    } catch (err) {
      console.error('❌ Güncelleme hatası:', err);
      res.status(500).send('❌ Güncelleme hatası: ' + err.message);
    }
  });
  app.put('/demirbaslar/:id/transfer', async (req, res) => {
    const { id } = req.params;
    const { ZimmetliKisi } = req.body;
    if (!ZimmetliKisi) {
      return res.status(400).send("Yeni zimmetli kişi gerekli");
    }
    try {
      const pool = await poolPromise;
      const eskiVeri = await pool.request()
        .input('Id', sql.Int, id)
        .query("SELECT ZimmetliKisi FROM Demirbaslar WHERE Id = @Id");
      const eskiKisi = eskiVeri.recordset[0]?.ZimmetliKisi || "Bilinmiyor";
      const result = await pool.request()
        .input('Id', sql.Int, id)
        .input('ZimmetliKisi', sql.NVarChar(400), ZimmetliKisi)
        .query(`
          UPDATE Demirbaslar
          SET ZimmetliKisi = @ZimmetliKisi
          WHERE Id = @Id
        `);
      if (result.rowsAffected[0] > 0) {
        const logSatiri = `${new Date().toISOString()} | ID: ${id} | ${eskiKisi} ➡️ ${ZimmetliKisi}\n`;
        const logYolu = path.join(__dirname, "logs", "transfer.log");
        fs.appendFile(logYolu, logSatiri, (err) => {
          if (err) console.error("📛 Log yazılamadı:", err);
          else console.log("📥 Log yazıldı:", logSatiri);
        });
        res.send("✅ Transfer başarıyla tamamlandı");
      } else {
        res.status(404).send("Demirbaş bulunamadı");
      }
    } catch (err) {
      console.error("❌ Transfer hatası:", err);
      res.status(500).send("❌ Transfer hatası: " + err.message);
    }
  });
  app.post("/transfer-log/temizle", (req, res) => {
    const logYolu = path.join(__dirname, "logs", "transfer.log");
    fs.writeFile(logYolu, "", (err) => {
      if (err) {
        console.error("❌ Log temizleme hatası:", err);
        return res.status(500).send("Temizlenemedi");
      }
      res.send("Log temizlendi");
    });
  });
  app.get("/transfer-log-export", async (req, res) => {
    const logYolu = path.join(__dirname, "logs", "transfer.log");
    try {
      const data = fs.readFileSync(logYolu, "utf-8");
      const satirlar = data.trim().split("\n").reverse();
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("TransferLog");
      sheet.columns = [
        { header: "Tarih", key: "tarih", width: 25 },
        { header: "ID", key: "id", width: 10 },
        { header: "Transfer", key: "transfer", width: 40 }
      ];
      satirlar.forEach(satir => {
        const [tarih, id, transfer] = satir.split(" | ");
        if (tarih && id && transfer) {
          sheet.addRow({ tarih, id, transfer });
        }
      });
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", "attachment; filename=transfer-log.xlsx");
      await workbook.xlsx.write(res);
      res.end();
    } catch (err) {
      console.error("❌ Excel log export hatası:", err);
      res.status(500).send("Excel dosyası oluşturulamadı.");
    }
  });
  app.get("/transfer-log.html", (req, res) => {
    const referer = req.headers.referer || "";
    const izinliRoller = ["mudur", "mudurYardimcisi"];
    try {
      const url = new URL(referer);
      const params = new URLSearchParams(url.search);
      const rol = params.get("rol") || "";
      if (izinliRoller.includes(rol)) {
        return res.sendFile(path.join(__dirname, "public", "transfer-log.html"));
      } else {
        return res.status(403).send("❌ Bu sayfaya erişim izniniz yok.");
      }
    } catch {
      return res.status(403).send("❌ Yetkisiz erişim.");
    }
  });
  app.post("/sifre-degistir", async (req, res) => {
  const { username, eski, yeni } = req.body;
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("username", sql.NVarChar, username)
      .query("SELECT Sifre FROM Kullanicilar WHERE KullaniciAdi = @username");
    if (result.recordset.length === 0) {
      return res.json({ mesaj: "Kullanıcı bulunamadı." });
    }
    const mevcutSifreHash = result.recordset[0].Sifre;
    const dogruMu = await bcrypt.compare(eski, mevcutSifreHash);
    if (!dogruMu) {
      return res.json({ mesaj: "Eski şifre yanlış." });
    }
    const yeniHash = await bcrypt.hash(yeni, 10);
    await pool
      .request()
      .input("username", sql.NVarChar, username)
      .input("yeniSifre", sql.NVarChar, yeniHash)
      .query("UPDATE Kullanicilar SET Sifre = @yeniSifre WHERE KullaniciAdi = @username");

    res.json({ mesaj: "Şifre başarıyla değiştirildi." });
  } catch (err) {
    console.error("Şifre değiştirme hatası:", err);
    res.status(500).json({ mesaj: "Sunucu hatası" });
  }
});
  app.post("/demirbaslar/toplu-ekle", async (req, res) => {
    if (!req.files || !req.files.dosya) {
      return res.status(400).send("❌ Dosya yüklenmedi.");
    }
    const workbook = xlsx.read(req.files.dosya.data, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
    try {
      const pool = await poolPromise;
      for (let row of rows) {
        const { Ad, Kategori, Fiyat, AlimTarihi, VerilisTarihi, ZimmetliKisi, Sehir, Ilce, GarantiSuresi, KullanimOmru, Durum, Lokasyon, Departman } = row;
        const [AnaKategori, AltKategori] = Kategori.split(" / ");
        const altKategoriKodlari = {
          "mouse": "MOU", "monitör": "MON", "laptop": "LAP",
          "kulaklık": "KUL", "powerbank": "POW", "cep telefonu": "CEP",
          "hoparlör": "HOP", "tablet": "TAB", "klavye": "KLA", "yazıcı": "YAZ",
          "masa lambası": "MLA", "sandalye": "SAN", "çalışma masası": "CSA"
        };
        const prefix = AnaKategori.toLowerCase() === "elektronik" ? "E-" : "M-";
        const altKod = altKategoriKodlari[AltKategori.toLowerCase()] || "XXX";
        const result = await pool.request()
          .input('Prefix', sql.NVarChar, prefix + altKod + '-%')
          .query(`SELECT TOP 1 SeriNo FROM Demirbaslar WHERE SeriNo LIKE @Prefix ORDER BY Id DESC`);
        let sayac = 1;
        if (result.recordset.length > 0) {
          const sonSeriNo = result.recordset[0].SeriNo;
          const numaraKismi = parseInt(sonSeriNo.split('-')[2]);
          sayac = numaraKismi + 1;
        }
        const seriNo = `${prefix}${altKod}-${sayac.toString().padStart(4, '0')}`;
        const amortisman = Fiyat && KullanimOmru ? (Fiyat / KullanimOmru).toFixed(2) : null;
        await pool.request()
          .input('Ad', sql.NVarChar(400), Ad)
          .input('Kategori', sql.NVarChar(400), Kategori)
          .input('Fiyat', sql.Decimal(10, 2), fiyatDegeri)
          .input('AlimTarihi', sql.Date, AlimTarihi || null)
          .input('VerilisTarihi', sql.Date, VerilisTarihi || null)
          .input('ZimmetliKisi', sql.NVarChar(400), ZimmetliKisi)
          .input('Sehir', sql.NVarChar(400), Sehir)
          .input('Ilce', sql.NVarChar(400), Ilce)
          .input('SeriNo', sql.NVarChar(100), seriNo)
          .input('GarantiSuresi', sql.Int, GarantiSuresi)
          .input('KullanimOmru', sql.Int, KullanimOmru)
          .input('AmortismanBedeli', sql.Decimal(10, 2), amortisman)
          .input('Durum', sql.NVarChar(100), Durum)
          .input('Lokasyon', sql.NVarChar(400), Lokasyon)
          .input('Departman', sql.NVarChar(100), Departman)
          .query(`
            INSERT INTO Demirbaslar (Ad, Kategori, AlimTarihi, VerilisTarihi, ZimmetliKisi, Sehir, Ilce, Fiyat,
              SeriNo, GarantiSuresi, KullanimOmru, AmortismanBedeli, Durum, Lokasyon, Departman)
            VALUES (@Ad, @Kategori, @AlimTarihi, @VerilisTarihi, @ZimmetliKisi, @Sehir, @Ilce, @Fiyat,
              @SeriNo, @GarantiSuresi, @KullanimOmru, @AmortismanBedeli, @Durum, @Lokasyon, @Departman)
          `);
      }
      res.send("✅ Tüm demirbaşlar başarıyla yüklendi.");
    } catch (err) {
      console.error("❌ Toplu ekleme hatası:", err);
      res.status(500).send("❌ Hata oluştu: " + err.message);
    }
  });
  const QRCode = require("qrcode");
  app.get("/qr/:id", async (req, res) => {
    const { id } = req.params;
    const host = req.headers.host;
    const veriURL = `http://${host}/qr.html?id=${id}`;
    try {
      const qr = await QRCode.toDataURL(veriURL);
      const html = `
        <html>
        <head>
          <title>Demirbaş QR</title>
          <style>
            body { text-align: center; font-family: sans-serif; margin-top: 50px; }
            img { max-width: 300px; }
          </style>
        </head>
        <body onload="window.print()">
          <h2>📦 Demirbaş QR Kodu</h2>
          <img src="${qr}" alt="QR Kod"><br><br>
          <p>${veriURL}</p>
        </body>
        </html>
      `;
      res.send(html);
    } catch (err) {
      res.status(500).send("❌ QR kod oluşturulamadı");
    }
  });
  app.get("/firma-kategoriler", async (req, res) => {
  const firmaId = parseInt(req.query.firmaId);
  if (!firmaId) return res.status(400).send("FirmaId gerekli");
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .query("SELECT * FROM FirmaKategoriler WHERE FirmaId = @firmaId");
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Firma kategoriler hatası:", err);
    res.status(500).send("Sunucu hatası");
  }
});
app.get("/firma-sehirler", async (req, res) => {
  const firmaId = parseInt(req.query.firmaId);
  if (!firmaId) return res.status(400).send("FirmaId gerekli");
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .query("SELECT * FROM FirmaSehirler WHERE FirmaId = @firmaId");
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Firma şehirler hatası:", err);
    res.status(500).send("Sunucu hatası");
  }
});
app.get("/firma-departmanlar", async (req, res) => {
  const firmaId = parseInt(req.query.firmaId);
  if (!firmaId) return res.status(400).send("FirmaId gerekli");
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .query("SELECT * FROM FirmaDepartmanlar WHERE FirmaId = @firmaId");
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Firma departmanlar hatası:", err);
    res.status(500).send("Sunucu hatası");
  }
});
app.get("/departmanlar", async (req, res) => {
  const firmaId = parseInt(req.query.firmaId);
  if (!firmaId) {
    return res.status(400).send("FirmaId gerekli");
  }
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .query("SELECT DepartmanAdi, DepartmanEN FROM FirmaDepartmanlar WHERE FirmaId = @firmaId");
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Departmanlar çekme hatası:", err);
    res.status(500).send("Departmanlar alınamadı");
  }
});
app.get("/sehirler", async (req, res) => {
  const firmaId = parseInt(req.query.firmaId);
  if (!firmaId) {
    return res.status(400).send("FirmaId gerekli");
  }
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .query("SELECT Sehir, Ilce FROM FirmaSehirler WHERE FirmaId = @firmaId");
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Şehir/ilçe çekme hatası:", err);
    res.status(500).send("Şehir/ilçe çekilemedi");
  }
});
app.get("/demirbas-sehirler", async (req, res) => {
  const firmaId = parseInt(req.query.firmaId);
  if (!firmaId) return res.status(400).send("FirmaId gerekli");

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .query(`
        SELECT DISTINCT Sehir 
        FROM Demirbaslar 
        WHERE FirmaId = @firmaId AND Sehir IS NOT NULL AND Sehir <> ''
      `);
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Demirbaş şehirler hatası:", err);
    res.status(500).send("Sunucu hatası");
  }
});

  app.get("/transfer-log", (req, res) => {
    const logYolu = path.join(__dirname, "logs", "transfer.log");
    fs.readFile(logYolu, "utf-8", (err, data) => {
      if (err) {
        console.error("❌ Log okuma hatası:", err);
        return res.status(500).send("Log okunamadı.");
      }
      const satirlar = data.trim().split("\n").reverse();
      res.json(satirlar);
    });
  });
app.get("/istatistik/kategori", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT Kategori, COUNT(*) as Adet
      FROM Demirbaslar
      GROUP BY Kategori
      ORDER BY COUNT(*) DESC
    `);
    res.json(result.recordset);
  } catch (err) {
    res.status(500).send("İstatistik hatası: " + err.message);
  }
});
app.get("/istatistik/sehir", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT Sehir, COUNT(*) AS Adet
      FROM Demirbaslar
      GROUP BY Sehir
      ORDER BY COUNT(*) DESC
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Sehir istatistik hatası:", err);
    res.status(500).send("Sehir istatistik hatası");
  }
});
app.get("/istatistik/yil", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT YEAR(AlimTarihi) AS Yil, COUNT(*) AS Adet
      FROM Demirbaslar
      WHERE AlimTarihi IS NOT NULL
      GROUP BY YEAR(AlimTarihi)
      ORDER BY Yil
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Yıl istatistik hatası:", err);
    res.status(500).send("Yıl istatistik hatası");
  }
});
app.get("/istatistik/durum", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT Durum, COUNT(*) AS Adet
      FROM Demirbaslar
      WHERE Durum IS NOT NULL
      GROUP BY Durum
      ORDER BY COUNT(*) DESC
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Durum istatistik hatası:", err);
    res.status(500).send("Durum istatistik hatası");
  }
});
app.get("/istatistik/zimmet", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT ZimmetliKisi, COUNT(*) AS Adet
      FROM Demirbaslar
      WHERE ZimmetliKisi IS NOT NULL
      GROUP BY ZimmetliKisi
      ORDER BY COUNT(*) DESC
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Zimmet istatistik hatası:", err);
    res.status(500).send("Zimmet istatistik hatası");
  }
});
app.get("/export", async (req, res) => {
  const auth = req.cookies.auth;
  if (!auth) return res.status(401).send("Oturum bulunamadı.");
  const { rol, firmaId } = JSON.parse(decodeURIComponent(auth));
  if (rol !== "mudur" && rol !== "mudurYardimcisi") {
    return res.status(403).send("❌ Yetkisiz erişim.");
  }
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("firmaId", sql.Int, firmaId)
      .query("SELECT * FROM Demirbaslar WHERE FirmaId = @firmaId");
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Demirbaslar");
    sheet.columns = Object.keys(result.recordset[0] || {}).map(key => ({
      header: key,
      key: key,
      width: 20
    }));
    result.recordset.forEach(row => {
      sheet.addRow(row);
    });
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", "attachment; filename=demirbaslar.xlsx");
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error("❌ Excel dışa aktarım hatası:", err);
    res.status(500).send("❌ Sunucu hatası.");
  }
});
app.post("/login", async (req, res) => {
  const { username, password, firmaId } = req.body;
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("username", sql.NVarChar, username)
      .input("firmaId", sql.Int, firmaId)
      .query("SELECT Sifre, Rol, FirmaId FROM Kullanicilar WHERE KullaniciAdi = @username AND FirmaId = @firmaId");
    if (result.recordset.length > 0) {
      const hashedPassword = result.recordset[0].Sifre;
      const rol = result.recordset[0].Rol;
      const isMatch = await bcrypt.compare(password, hashedPassword);
      if (isMatch) {
const authData = JSON.stringify({ username, rol, firmaId });
res.cookie("auth", authData, {
  path: "/",
  sameSite: "Lax",
  httpOnly: false
});
        return res.json({ mesaj: "Giriş başarılı" });
      }
    }
    res.status(401).json({ mesaj: "Kullanıcı adı veya şifre hatalı" });
  } catch (err) {
    console.error("❌ Login hatası:", err);
    res.status(500).send({ mesaj: "Sunucu hatası" });
  }
});
 app.post("/kullanicilar", async (req, res) => {
  const { KullaniciAdi, Sifre, Rol, FirmaId } = req.body; // FirmaId dahil et
  try {
    const hashedPassword = await bcrypt.hash(Sifre, saltRounds);
    const pool = await poolPromise;
    await pool.request()
      .input("KullaniciAdi", sql.NVarChar, KullaniciAdi)
      .input("Sifre", sql.NVarChar, hashedPassword)
      .input("Rol", sql.NVarChar, Rol)
      .input("FirmaId", sql.Int, FirmaId)
      .query(`
        INSERT INTO Kullanicilar (KullaniciAdi, Sifre, Rol, FirmaId)
        VALUES (@KullaniciAdi, @Sifre, @Rol, @FirmaId)
      `);
    res.status(201).send("✅ Kullanıcı eklendi!");
  } catch (err) {
    console.error("❌ Kullanıcı ekleme hatası:", err);
    res.status(500).send("❌ Kullanıcı ekleme hatası: " + err.message);
  }
});
  app.listen(port, () => {
    console.log(`✅ Sunucu çalışıyor: http://localhost:${port}`);
  });