# User Manual

## Ringkas

Panduan ini ditujukan untuk operator toko, kasir, gudang, dan supervisor yang memakai aplikasi Toko Tani Makmur POS setiap hari.

## Login dan Navigasi

1. Buka aplikasi lalu masuk dengan email dan password yang diberikan administrator.
2. Setelah login, sistem akan mengarahkan pengguna sesuai peran.
3. Gunakan sidebar untuk berpindah ke Dashboard, POS, Produk, Pembelian, Laporan, dan Pengaturan.

## POS

1. Buka menu POS.
2. Cari produk lalu tambahkan ke keranjang.
3. Pilih pelanggan jika transaksi terkait akun pelanggan.
4. Atur kuantitas, diskon, dan metode pembayaran.
5. Selesaikan transaksi lalu cetak atau simpan receipt sesuai kebutuhan.

## Pembelian dan Penerimaan

1. Buat Purchase Order dari menu Pembelian.
2. Pilih supplier dan produk, lalu simpan draft atau submit.
3. Saat barang datang, buka detail PO lalu buat GRN.
4. Masukkan jumlah diterima, batch, tanggal kedaluwarsa jika ada, lalu simpan.

## Stok Opname

1. Buka menu Stok Opname.
2. Buat sesi baru berdasarkan kategori atau semua produk.
3. Isi stok aktual untuk setiap produk.
4. Simpan untuk menghasilkan adjustment stok.

## Laporan

1. Gunakan filter tanggal, supplier, pelanggan, atau kategori sesuai jenis laporan.
2. Review ringkasan di atas tabel.
3. Gunakan export CSV, XLSX, PDF, atau print bila diperlukan.

## Pengaturan

1. Masuk ke Pengaturan untuk mengubah informasi toko, nomor dokumen, inventori, pajak, tampilan, dan printer.
2. Simpan setiap tab setelah perubahan selesai.

## Troubleshooting

- Jika halaman memuat ulang ke login, periksa status sesi pengguna.
- Jika export tidak muncul, ulangi dari browser desktop terbaru.
- Jika transaksi gagal tersimpan, cek koneksi internet dan status Supabase.
- Jika receipt transfer diperlukan, pastikan bucket `receipts` tersedia di Supabase Storage.

## Catatan Operasional

- Gunakan data demo hanya di staging atau lingkungan pelatihan.
- Jangan memakai `SUPABASE_SERVICE_ROLE_KEY` di browser atau membagikannya ke operator.
- Lakukan smoke test setelah deploy: login, POS, PO, GRN, laporan, dan pengaturan.
