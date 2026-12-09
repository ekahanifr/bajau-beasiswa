Aplikasi Pengajuan Bantuan Biaya Pendidikan

# Pemahaman terhadap permasalahan

Sekolah dengan lebih dari seribu siswa masih memproses bantuan biaya pendidikan secara manual. Data siswa diketik ulang oleh operator ke Excel, dokumen diperiksa satu per satu, dan penilaian antar asesor tidak seragam. Akibatnya proses lambat, rawan salah input, dan hasilnya tidak konsisten.
------------------------------------------------------------------------------------------------
# Pendekatan penyelesaian masalah

Siswa mengisi data dan mengunggah dokumen sendiri lewat form web, sehingga tidak ada lagi pengetikan ulang. Operator dan asesor memeriksa dokumen dari halaman yang sama, lalu sistem menghitung skor awal secara otomatis. Pengajuan yang lolos bisa direkomendasikan ke survei rumah. Setelah survei, sistem menentukan keputusan akhir berdasarkan skor awal dan hasil survei.
------------------------------------------------------------------------------------------------
# Asumsi dan keputusan teknis

Siswa cukup memakai NISN tanpa login, sesuai permintaan, agar mudah digunakan. Risikonya, siapa pun yang tahu NISN bisa mengubah data selama pengajuannya belum berjalan.

Penilaian awal memakai bobot yang saya tentukan sendiri karena soal tidak menyebut aturannya. Penghasilan mendapat bobot terbesar karena inti program adalah kemampuan ekonomi keluarga. Nilai rapor tidak dinilai. Semua angka ada di satu file konfigurasi agar mudah diubah setelah dikalibrasi dengan sekolah.

Keputusan akhir tetap melibatkan surveyor. Skor angka saja tidak bisa menyetujui bantuan.

------------------------------------------------------------------------------------------------
# Keterbatasan solusi dan potensi pengembangan

- Halaman admin belum memakai login, dan semua pengguna admin memiliki hak yang sama. 
- Data database juga belum tersimpan permanen. 
- Dokumen hanya dicek format dan ukurannya, belum keasliannya. 
- Bobot skor perlu diuji dengan data nyata sekolah.

Pengembangan yang paling penting adalah login dengan peran terpisah, database yang permanen, halaman cek status untuk siswa, dan notifikasi saat status berubah. Ekspor laporan dan formulir survei dari ponsel juga akan sangat membantu.

------------------------------------------------------------------------------------------------
# Cara menjalankan aplikasi

- Pasang Node.js 18.18 atau yang terbaru 
- Pasang MySQL lokal (Xampp/Laragon)
- Jalankan perintah npm run up di terminal (command ini akan mengeksekusi seluruh setup node_module, database, seeder dummy, dan menjalankan aplikasi)

Setelah jalan, buka localhost port 3000 di browser.