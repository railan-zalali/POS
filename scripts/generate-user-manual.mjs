import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
  renderToFile,
} from '@react-pdf/renderer'

const outputPath = path.resolve('docs', 'USER_MANUAL.pdf')

Font.registerHyphenationCallback((word) => [word])

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 42,
    paddingHorizontal: 38,
    fontSize: 11,
    fontFamily: 'Helvetica',
    color: '#17351a',
    lineHeight: 1.45,
    backgroundColor: '#f6faf1',
  },
  hero: {
    marginBottom: 18,
    padding: 18,
    borderRadius: 12,
    backgroundColor: '#e6f3db',
    border: '1 solid #b8d8a5',
  },
  title: {
    fontSize: 22,
    fontWeight: 700,
    color: '#204b22',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 11,
    color: '#365f38',
  },
  section: {
    marginBottom: 14,
    paddingBottom: 8,
    borderBottom: '1 solid #d8e7cd',
  },
  heading: {
    fontSize: 14,
    fontWeight: 700,
    color: '#204b22',
    marginBottom: 8,
  },
  paragraph: {
    marginBottom: 6,
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 4,
    paddingRight: 12,
  },
  bullet: {
    width: 12,
    color: '#4d9638',
    fontWeight: 700,
  },
  bulletText: {
    flex: 1,
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 38,
    right: 38,
    fontSize: 9,
    color: '#5f7d60',
    textAlign: 'center',
  },
})

const sections = [
  {
    title: 'Login dan Navigasi',
    items: [
      'Masuk menggunakan email dan password dari administrator.',
      'Setelah login, sistem akan mengarahkan pengguna sesuai role.',
      'Gunakan sidebar untuk berpindah ke Dashboard, POS, Produk, Pembelian, Laporan, dan Pengaturan.',
    ],
  },
  {
    title: 'POS',
    items: [
      'Cari produk lalu tambahkan ke keranjang.',
      'Pilih pelanggan bila transaksi terkait akun pelanggan.',
      'Atur kuantitas, diskon, dan metode pembayaran.',
      'Selesaikan transaksi lalu cetak atau simpan receipt bila diperlukan.',
    ],
  },
  {
    title: 'Pembelian dan Penerimaan',
    items: [
      'Buat Purchase Order dari menu Pembelian.',
      'Pilih supplier dan produk, lalu simpan draft atau submit.',
      'Saat barang datang, buka detail PO lalu buat GRN.',
      'Masukkan jumlah diterima, batch, dan tanggal kedaluwarsa bila ada.',
    ],
  },
  {
    title: 'Stok Opname dan Laporan',
    items: [
      'Buat sesi opname baru berdasarkan kategori atau semua produk.',
      'Isi stok aktual lalu simpan untuk menghasilkan adjustment stok.',
      'Gunakan filter laporan sesuai kebutuhan dan pakai export CSV, XLSX, PDF, atau print.',
    ],
  },
  {
    title: 'Pengaturan dan Troubleshooting',
    items: [
      'Gunakan halaman Pengaturan untuk informasi toko, nomor dokumen, inventori, pajak, tampilan, dan printer.',
      'Jika aplikasi kembali ke halaman login, periksa status sesi pengguna.',
      'Jika transaksi gagal atau export tidak muncul, ulangi dari browser desktop terbaru dan cek koneksi Supabase.',
      'Gunakan data demo hanya di staging atau lingkungan pelatihan.',
    ],
  },
]

const ManualDocument = () =>
  React.createElement(
    Document,
    null,
    React.createElement(
      Page,
      { size: 'A4', style: styles.page },
      React.createElement(
        View,
        { style: styles.hero },
        React.createElement(Text, { style: styles.title }, 'Toko Tani Makmur POS'),
        React.createElement(
          Text,
          { style: styles.subtitle },
          'Panduan operator untuk kasir, gudang, supervisor, dan admin toko.'
        )
      ),
      ...sections.map((section) =>
        React.createElement(
          View,
          { key: section.title, style: styles.section },
          React.createElement(Text, { style: styles.heading }, section.title),
          ...section.items.map((item) =>
            React.createElement(
              View,
              { key: `${section.title}-${item}`, style: styles.bulletRow },
              React.createElement(Text, { style: styles.bullet }, '-'),
              React.createElement(Text, { style: styles.bulletText }, item)
            )
          )
        )
      ),
      React.createElement(
        Text,
        { style: styles.footer, fixed: true },
        'Toko Tani Makmur POS • Manual operator internal • 2026'
      )
    )
  )

fs.mkdirSync(path.dirname(outputPath), { recursive: true })
await renderToFile(React.createElement(ManualDocument), outputPath)
