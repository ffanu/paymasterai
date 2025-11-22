# PayMaster AI - Sistem Manajemen Penggajian Cerdas

PayMaster AI adalah aplikasi manajemen penggajian komprehensif berbasis peran yang dibangun dengan React, TypeScript, dan Tailwind CSS. Aplikasi ini telah **dilokalisasi sepenuhnya ke dalam Bahasa Indonesia** dan menggunakan format mata uang **Rupiah (IDR)**.

Sistem ini menyederhanakan seluruh proses penggajian—mulai dari pelacakan absensi, manajemen pinjaman yang kompleks dengan bunga, hingga perhitungan gaji otomatis dan wawasan keuangan bertenaga AI menggunakan Google Gemini API.

## 🚀 Fitur Utama

### 🇮🇩 Lokalisasi & Format Indonesia
*   **Bahasa**: Seluruh antarmuka (Menu, Notifikasi, Laporan) menggunakan Bahasa Indonesia baku.
*   **Mata Uang**: Semua nilai finansial diformat dalam Rupiah (Rp) dengan pemisahan ribuan yang tepat.

### 🔐 Keamanan Tingkat Lanjut
*   **Enkripsi Klien**: Menggunakan **Web Crypto API (AES-GCM)** untuk mengenkripsi data sensitif di `localStorage`. Data tidak dapat dibaca tanpa kunci yang dihasilkan sistem.
*   **Audit Trail**: Mencatat setiap tindakan penting (Login, Persetujuan Pinjaman, Penutupan Gaji) untuk akuntabilitas.

### 👥 Kontrol Akses Berbasis Peran
*   **Superadmin/Admin**: Kontrol penuh atas absensi, pinjaman, proses penggajian, manajemen pengguna, dan konfigurasi sistem.
*   **Karyawan**: Dasbor pribadi, pengajuan pinjaman, melihat status, dan mengunduh slip gaji.

### 📊 Dasbor Interaktif
*   Statistik real-time (Total Karyawan, Sisa Hutang, Peringatan Absensi).
*   **Pusat Notifikasi**: Pemberitahuan sistem untuk persetujuan pinjaman, penolakan, dan pengingat penting.
*   **Grafik Tren**: Visualisasi pengeluaran gaji (Admin) atau riwayat pendapatan (Karyawan).

### 📅 Manajemen Absensi
*   Pelacakan absensi bulanan.
*   **Aksi Massal (Bulk)**: Pilih banyak karyawan sekaligus untuk mengatur hari kerja atau hari absen.
*   **Impor/Ekspor CSV**: Dukungan penuh untuk mengunggah data absensi dari file CSV dan mengekspor laporan.
*   **Validasi Penguncian**: Mencegah perubahan data absensi jika penggajian bulan tersebut sudah ditutup.

### 💰 Sistem Manajemen Pinjaman Canggih
*   **Tipe Pinjaman**: Admin dapat menentukan jenis pinjaman (mis. KPR, Medis) dengan suku bunga khusus.
*   **Kalkulasi Bunga**: Mendukung metode **Bunga Sederhana (Flat)** dan **Bunga Majemuk (Compound)**.
*   **Alur Pengajuan**: Karyawan dapat mengajukan pinjaman dengan pratinjau pembayaran *real-time* (Pokok vs Bunga).
*   **Visualisasi Progres**: Bar progres visual yang menunjukkan status pelunasan saat ini dan proyeksi setelah pembayaran berikutnya.
*   **Rincian Pembayaran**: Breakdown mendetail antara pembayaran Pokok dan Bunga yang telah dibayarkan.

### 💸 Pemrosesan Penggajian Otomatis
*   **Kalkulasi Satu Klik**: Menghitung gaji bersih secara otomatis: `Gaji Pokok - (Potongan Absen + Cicilan Pinjaman)`.
*   **Mode Pratinjau & Kunci**: Mode draft untuk pengecekan sebelum finalisasi (Penutupan) bulan.
*   **Slip Gaji PDF**: Hasilkan slip gaji PDF profesional dengan **Kode QR** unik untuk validasi.
*   **Integrasi AI Gemini**:
    *   Analisis anomali pengeluaran.
    *   Ringkasan eksekutif otomatis setelah penutupan gaji.
    *   Chatbot "Tanya AI" untuk kueri data gaji (misal: "Bandingkan gaji bulan ini dengan bulan lalu").

## 🛠️ Teknologi

*   **Frontend**: React 19, TypeScript
*   **Styling**: Tailwind CSS, FontAwesome
*   **Routing**: React Router DOM
*   **State Management**: React Context API + Secure Local Storage
*   **AI Integration**: Google GenAI SDK (`@google/genai`)
*   **PDF**: jsPDF, jsPDF-AutoTable
*   **Security**: Web Crypto API

## 🏁 Panduan Penggunaan

1.  **Login**:
    *   Gunakan halaman Login untuk masuk sebagai simulasi pengguna.
    *   **Alice (Superadmin)**: Akses penuh.
    *   **Charlie (Karyawan)**: Akses terbatas (Pinjaman, Slip Gaji Pribadi).

2.  **Mengelola Pinjaman**:
    *   **Admin**: Ke menu "Pinjaman" -> "Tipe Pinjaman" untuk mengatur bunga.
    *   **Karyawan**: "Ajukan Pinjaman", pilih tipe, dan lihat simulasi cicilan.
    *   **Admin**: Setujui pinjaman dan tetapkan besar angsuran bulanan.

3.  **Memproses Gaji**:
    *   Ke menu **Absensi**: Isi manual atau Impor CSV.
    *   Ke menu **Penggajian**: Sistem otomatis menghitung draft.
    *   Periksa peringatan validasi (misal: Gaji minus atau data absen tidak lengkap).
    *   Klik **Finalisasi & Tutup** untuk mengunci periode.
    *   Gunakan **Analisis AI** untuk mendapatkan wawasan otomatis.

4.  **Persistensi Data**:
    *   Data disimpan terenkripsi di browser. Refresh halaman tidak akan menghapus data.
    *   Hapus `localStorage` jika ingin mereset aplikasi ke pengaturan awal.

## 📄 Lisensi
Proyek ini adalah open-source dan tersedia untuk tujuan demonstrasi dan pendidikan.
