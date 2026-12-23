# Hadirin

Sistem Daftar Hadir Online Berbasis QR Code dan Tanda Tangan Elektronik untuk kegiatan kedinasan Balai Besar Kekarantinaan Kesehatan (BBKK) Tanjung Priok.

## Language

**Kegiatan (`Event`)**:
Sesi rapat atau acara kedinasan terjadwal yang diajukan oleh Admin Tim Kerja untuk dibuka presensinya setelah disetujui.
_Avoid_: Agenda, Acara

**Ruang Rapat (`Room`)**:
Lokasi fisik ruangan tempat pelaksanaan Kegiatan yang dicek ketersediaannya agar tidak terjadi bentrok jadwal.
_Avoid_: Tempat, Ruangan

**Peserta (`Attendee`)**:
Individu internal BBKK maupun eksternal yang tercatat hadir pada suatu Kegiatan beserta identitas kedinasan dan tanda tangan elektroniknya.
_Avoid_: Tamu, Partisipan

**Evaluasi Kegiatan (`Evaluation`)**:
Kritik, saran, dan masukan yang diberikan oleh Peserta setelah mengisi presensi tanpa penilaian rating.
_Avoid_: Evaluasi IKM, Kuesioner, Feedback

**Profil Penandatangan (`Signatory`)**:
Master data pejabat penandatangan yang disimpan oleh Admin Tim Kerja sebagai templat untuk dipakai ulang pada berkas SPJ.
_Avoid_: Master TTD

**Pimpinan Kegiatan**:
Identitas dan tanda tangan penandatangan yang melekat sebagai snapshot pada satu Kegiatan tertentu untuk ditampilkan di berkas rekapitulasi SPJ.
_Avoid_: Penandatangan Kegiatan

**Lokasi Kerja (`WorkLocation`)**:
Titik koordinat geografis beserta radius batas jarak yang digunakan untuk memvalidasi lokasi pengisian presensi Peserta.
_Avoid_: Titik Geofence, Kantor
