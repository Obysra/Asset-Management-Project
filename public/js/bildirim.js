function bildirimGoster(mesaj) {
  if (window.ayar?.Bildirim) alert(mesaj);
  if (window.ayar?.SesBildirim) {
    const ses = new SpeechSynthesisUtterance(mesaj);
    window.speechSynthesis.speak(ses);
  }
}
(async () => {
  if (!window.ayar) {
    try {
      const cookie = document.cookie
        .split("; ")
        .find(c => c.startsWith("auth="));
      if (cookie) {
        const decoded = decodeURIComponent(cookie.split("=")[1]);
        const parsed = JSON.parse(decoded);
        const res = await fetch(`/ayarlar/${parsed.username}`);
        const ayarData = await res.json();
        window.ayar = ayarData;
      }
    } catch (e) {
      console.warn("⚠️ Otomatik ayar alınamadı:", e);
    }
  }
})();
