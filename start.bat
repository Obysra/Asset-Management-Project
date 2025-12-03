@echo off
title Demirbaş Takip Sistemi
color 0A

echo 🚀 Sunucu başlatılıyor...

:: Node_modules klasörü var mı kontrol et
IF NOT EXIST "node_modules" (
  echo 📦 Gerekli paketler yükleniyor...
  npm install
)

:: Sunucuyu başlat
start "" http://localhost:3010/login.html
node app.js

pause
