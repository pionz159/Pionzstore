# Deploy PIONZ STORE ke Cloudflare Workers + D1

## 1. Database
Database `pionz-db` sudah dihubungkan melalui `wrangler.jsonc`.

## 2. Upload project ke GitHub
1. Buat repository GitHub (disarankan Private).
2. Upload seluruh isi folder project ini: `wrangler.jsonc`, `worker.js`, dan folder `public`.
3. Di Cloudflare buka Workers & Pages > Create application > Connect to Git.
4. Pilih repository tersebut. Pastikan nama Worker `pionz-store`.
5. Karena konfigurasi Wrangler sudah tersedia, ikuti pengaturan build yang direkomendasikan Cloudflare untuk project Worker ini lalu deploy.

Alternatif melalui PC, dari folder project jalankan:
    npx wrangler login
    npx wrangler deploy

## 3. Atur Secrets dan Variables
Di Cloudflare > Workers & Pages > pionz-store > Settings > Variables and Secrets, tambahkan:
- `SESSION_SECRET` sebagai Secret: buat teks acak panjang minimal 32 karakter.
- `ADMIN_EMAIL` sebagai Variable: isi alamat email admin milik sendiri.
- `ADMIN_PASSWORD` sebagai Secret: buat password admin baru yang kuat dan unik.

Jangan gunakan password contoh dari arsip atau membagikan nilai Secret kepada siapa pun. Simpan kredensial dengan aman.

## 4. Login admin
Buka `https://NAMA-WORKER.SUBDOMAIN.workers.dev/admin` setelah deployment berhasil. Akun admin pertama dibuat otomatis dari `ADMIN_EMAIL` dan `ADMIN_PASSWORD` ketika login pertama.

Tabel database dibuat otomatis oleh Worker saat menerima request API pertama.

## Catatan pembaruan
- Logo PIONZSTORE NEW ERA (logo-wordmark.png) dipakai di header, footer, tombol bantuan, kartu beranda, favicon, dan admin. Logo lama otomatis diganti sekali saat Worker pertama jalan. Logo bisa diganti lagi lewat Admin > Beranda dan banner > Logo.
- Foto akun/spek sekarang disimpan sampai 1600 px (kualitas tinggi) dan ditampilkan penuh tanpa lapisan gelap. Foto lama yang sudah terlanjur diperkecil perlu diunggah ulang dari file asli. Tiap akun bisa punya 3 foto spek.
- Tautan privat dan kode unik sudah dihapus. Pelanggan menyimpan nomor pesanan; dari perangkat lain bisa cek lewat nomor pesanan + nomor WhatsApp saat memesan. Total pembayaran = harga paket + add-on.
- Form Laporan disederhanakan: nomor yang dilaporkan + cerita singkat, masuk ke Admin > Joki Kontak > Laporan.
- Harga pesanan dihitung server (tidak bisa diubah dari browser).
- Isi nomor WhatsApp admin di Admin > Pengaturan (waMain), kalau tidak tombol WhatsApp masih menuju nomor contoh.
- Pembayaran yang ditolak admin kini memberi waktu 15 menit lagi untuk unggah bukti baru dan alasannya tampil ke pelanggan. Pesanan kedaluwarsa yang ditandai lunas oleh admin hidup kembali.
- Cek Nomor di halaman Laporan kini mengenali nomor yang diblokir admin.
- Akun tanpa foto kini menampilkan logo PIONZSTORE utuh (tidak terpotong atau gelap) di kartu dan halaman detail.
- index.html kini juga menampilkan logo saat dibuka langsung dari penyimpanan (tanpa server), karena logo cadangan ikut tertanam di dalamnya.

## Pembaruan: tampilan Lagoon, produk gratis, kode promo
- Tampilan: warna TIDAK diubah. Yang berubah hanya font (Plus Jakarta Sans/Sora), sudut, garis, dan gaya komponen.
- Admin > Produk gratis: atur gratisan (Joki Kontak gratis, klaim biasa, atau tautan), kuota, tanggal berakhir, dan lihat klaim masuk. Menu Gratis, tile beranda, dan halamannya TIDAK tampil di situs sampai kamu menyalakan minimal satu produk gratis. Contoh "Joki Kontak Gratis 1 Hari" dibuat dalam keadaan mati; edit lalu nyalakan. Kalau mau tile di beranda, tambahkan lewat Admin > Beranda (tautan #gratis). Kuota, satu klaim per nomor, dan batas per jaringan dicek di server.
- Admin > Kode promo: diskon persen/nominal, minimal pesanan, kuota, masa berlaku. Dihitung di server.
- Admin > Template WhatsApp: balasan cepat, tombolnya muncul di detail pesanan.
- Dashboard dan notifikasi kini mengingatkan klaim gratis belum diproses dan kontak yang habis dalam 2 hari.
- Perbaikan: tombol "Unduh konfigurasi" di Cadangan sebelumnya error (variabel testimonials tidak ada).
- Kolom database baru (fid, promo, disc) ditambahkan otomatis saat request API pertama.

## Pembaruan: tampilan profesional
- Storefront dan admin panel didesain ulang: palet netral, tipografi seragam, tanpa efek neon/gradien, kartu dan tombol lebih rapi, footer dan header baru.
- Tema bawaan "Neon biru" diganti "Biru malam". Situs yang masih memakai tema bawaan otomatis beralih saat request API pertama; tema buatan sendiri tidak diubah.
- Teks peringatan Joki Kontak kini statis (tidak berjalan lagi). Logika pesanan, pembayaran, dan API tidak diubah.
