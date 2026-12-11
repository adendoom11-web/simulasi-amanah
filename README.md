# Simulasi Pembiayaan Amanah (Nasabah Eksternal)

Aplikasi mandiri kalkulator simulasi pembiayaan kendaraan **Amanah (Nasabah Eksternal)** — Pegadaian Syariah Cabang Daan Mogot.

## Fitur
- Pilihan **Zonasi Tarif Wilayah (Wilayah 1: TLO 1,76%, Wilayah 2: TLO 1,80%, Wilayah 3: TLO 0,67%)** lengkap dengan informasi cakupan daerah dan contoh kode plat nomor (Nopol).
- Pilihan **katalog motor otomatis** (20 varian motor listrik dengan Harga OTR & saran Uang Pinjaman otomatis, tetap bisa diubah manual).
- Perhitungan otomatis untuk tenor **12, 18, 24, dan 36 bulan** (TLO, IJK Eksternal, Administrasi, Warmeking/Fidusia, Total DP & Admin, dan Angsuran per Bulan).
- Format input nominal otomatis dalam Rupiah (`Rp ...`) serta tombol saran otomatis DP 10%.
- **Ekspor Gambar Nasabah (PNG)** ringkasan simulasi pembiayaan.
- Responsif untuk desktop maupun HP.

## Cara Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

## Cara Push ke GitHub Secara Mandiri
1. Buat repositori baru kosong di GitHub (misalnya `simulasi-amanah-eksternal`).
2. Jalankan perintah berikut di dalam folder proyek ini:
```bash
git remote add origin https://github.com/USERNAME/simulasi-amanah-eksternal.git
git branch -M main
git push -u origin main
```
3. Setelah di-push, proyek bisa langsung di-deploy ke **Vercel** atau **Netlify** tanpa memerlukan konfigurasi database maupun `.env`.
