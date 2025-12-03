window.dilEN = {
  sayfaBaslik: "📋 Inventory Management System",
  hosgeldin: username => `👋 Welcome ${username}`,
  etiketler: {
    zimmetli: "Assignee",
    kategori: "Category",
    yil: "Purchase Year",
    durum: "Status",
    sehir: "City",
    departman: "Department"
  },
  secenekler: {
    zimmetli: "🔍 All Assignees",
    kategori: "All Categories",
    yil: "All Years",
    durum: "All Statuses",
    sehir: "All Cities",
    departman: "All Departments"
  },
  butonlar: {
    sil: "Delete",
    guncelle: "Update",
    transfer: "Transfer",
    qr: "QR Code"
  },
  bildirimler: {
    silindi: "Asset deleted!",
  },
menu: [
  ["👤 Add User", "/kullanici-ekle.html", ["mudur", "mudurYardimcisi"]],
  ["🗑️ Delete User", "/kullanici-sil.html", ["mudur"]],
  ["📦 Add Asset", "/demirbas-ekle.html", ["mudur", "mudurYardimcisi"]],
  ["📥 Bulk Add", "/toplu-ekle.html", ["mudur", "mudurYardimcisi"]],
  ["📚 Define Data", "/veri-tanimla.html", ["mudur", "mudurYardimcisi"]],
  ["📁 Export", "#", ["mudur", "mudurYardimcisi"], "disariAktar()"],
  ["📊 Charts", "/charts.html", ["mudur", "mudurYardimcisi"]],
  ["📄 Transfer Logs", "/transfer-log.html", ["mudur", "mudurYardimcisi"]],
  { type: "hr" },
  ["⚙️ Settings", "/ayarlar.html", ["mudur", "mudurYardimcisi", "personel"]],
  ["🚪 Logout", "#", ["mudur", "mudurYardimcisi", "personel"], "cikisYap()"]
],
  kartEtiketleri: {
  seriNo: "Serial No",
  ad: "Product Name",
  kategori: "Category",
  durum: "Status",
  fiyat: "Price",
  garanti: "Warranty",
  omur: "Life Span",
  amortisman: "Depreciation",
  alim: "Purchase Date",
  verilis: "Assignment Date",
  zimmetli: "Assignee",
  sehir: "City",
  ilce: "District",
  lokasyon: "Location",
  departman: "Department",
},
  sayfaKontroller: {
    ileri: "Next ⏩",
    geri: "⏪ Back"
  },

  sayfaMetni: (adet, sayfa, toplam) => `${adet} records listed. Page ${sayfa} / ${toplam}`,

  veriCevir: {
    durumCevir: {
  "Çalışıyor (Kullanımda)": "Working (In Use)",
  "Çalışıyor (Pasif)": "Working (Idle)",
  "Bakımda": "Under Maintenance",
  "Arızalı": "Faulty",
  "Hurdaya Ayrıldı": "Scrapped"
},
      departmanlar: {
  "Housekeeping": "Housekeeping",
  "Resepsiyon": "Reception",
  "Teknik Servis": "Technical Service",
  "Mutfak": "Kitchen",
  "Genel Alanlar": "Public Areas"
},
kategoriCevir: {
  "Elektronik / Mouse": "Electronics / Mouse",
  "Elektronik / Monitör": "Electronics / Monitor",
  "Elektronik / Laptop": "Electronics / Laptop",
  "Elektronik / Kulaklık": "Electronics / Headphone",
  "Elektronik / Powerbank": "Electronics / Powerbank",
  "Elektronik / Cep Telefonu": "Electronics / Mobile Phone",
  "Elektronik / Hoparlör": "Electronics / Speaker",
  "Elektronik / Tablet": "Electronics / Tablet",
  "Elektronik / Klavye": "Electronics / Keyboard",
  "Elektronik / Yazıcı": "Electronics / Printer",
  "Mobilya / Masa Lambası": "Furniture / Desk Lamp",
  "Mobilya / Sandalye": "Furniture / Chair",
  "Mobilya / Çalışma Masası": "Furniture / Work Desk"
},
    assigneeBos: "EMPTY",
    yilSonu: " year(s)",
    amortismanSonu: " ₺ / year",
    bosTire: "—"
  },

};
