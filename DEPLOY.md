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
