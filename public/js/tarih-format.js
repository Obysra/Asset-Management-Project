function formatTarih(tarih, format = "YYYY-MM-DD") {
  if (!tarih) return "-";
  const date = new Date(tarih);
  if (isNaN(date)) return tarih;

  const gun = ("0" + date.getDate()).slice(-2);
  const ay = ("0" + (date.getMonth() + 1)).slice(-2);
  const yil = date.getFullYear();

  switch (format) {
    case "DD.MM.YYYY":
      return `${gun}.${ay}.${yil}`;
    case "YYYY-MM-DD":
      return `${yil}-${ay}-${gun}`;
    case "MM/DD/YYYY":
      return `${ay}/${gun}/${yil}`;
    default:
      return tarih;
  }
}
