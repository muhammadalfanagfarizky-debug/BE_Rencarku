const { Reservasi, Mobil, Pelanggan, User, Pembayaran } = require('../models');
const XLSX = require('xlsx');
const PDFDocument = require('pdfkit');

// Format rupiah
const formatRupiah = (angka) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(angka);
};

// Format tanggal
const formatTanggal = (tanggal) => {
  if (!tanggal) return '-';
  return new Date(tanggal).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric'
  });
};

// Export Excel
const exportExcel = async (req, res) => {
  try {
    const reservasi = await Reservasi.findAll({
      include: [
        {
          model: Pelanggan,
          as: 'pelanggan',
          include: [{ model: User, as: 'user', attributes: ['nama', 'email'] }]
        },
        { model: Mobil, as: 'mobil' },
        { model: Pembayaran, as: 'pembayaran' }
      ],
      order: [['created_at', 'DESC']]
    });

    const data = reservasi.map((r, index) => ({
      'No': index + 1,
      'ID Reservasi': r.id_reservasi,
      'Nama Pelanggan': r.pelanggan?.user?.nama || '-',
      'Email': r.pelanggan?.user?.email || '-',
      'Mobil': r.mobil ? `${r.mobil.merk} ${r.mobil.tipe}` : '-',
      'Plat Nomer': r.mobil?.plat_nomer || '-',
      'Tanggal Sewa': formatTanggal(r.tgl_sewa),
      'Tanggal Kembali': formatTanggal(r.tgl_kembali),
      'Total Biaya': parseFloat(r.total_biaya),
      'Status Reservasi': r.status_reservasi,
      'Status Pembayaran': r.pembayaran?.status_bayar || '-',
      'Metode Pembayaran': r.pembayaran?.metode_pembayaran || '-'
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan Reservasi');

    // Style header
    const range = XLSX.utils.decode_range(ws['!ref']);
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const address = XLSX.utils.encode_col(C) + '1';
      if (!ws[address]) continue;
      ws[address].s = {
        font: { bold: true },
        fill: { fgColor: { rgb: '4472C4' } },
        alignment: { horizontal: 'center' }
      };
    }

    // Set lebar kolom
    ws['!cols'] = [
      { wch: 5 }, { wch: 12 }, { wch: 20 }, { wch: 25 }, { wch: 20 },
      { wch: 15 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 20 },
      { wch: 18 }, { wch: 18 }
    ];

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename=laporan_reservasi.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    console.error('Export Excel error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan saat export Excel.', error: error.message });
  }
};

// Export PDF
const exportPDF = async (req, res) => {
  try {
    const reservasi = await Reservasi.findAll({
      include: [
        {
          model: Pelanggan,
          as: 'pelanggan',
          include: [{ model: User, as: 'user', attributes: ['nama', 'email'] }]
        },
        { model: Mobil, as: 'mobil' },
        { model: Pembayaran, as: 'pembayaran' }
      ],
      where: {},
      order: [['created_at', 'DESC']]
    });

    // Hitung total pendapatan
    const totalPendapatan = reservasi
      .filter(r => r.pembayaran?.status_bayar === 'verified')
      .reduce((sum, r) => sum + parseFloat(r.total_biaya), 0);

    const doc = new PDFDocument({ margin: 50, size: 'A4', layout: 'landscape' });

    res.setHeader('Content-Disposition', 'attachment; filename=laporan_reservasi.pdf');
    res.setHeader('Content-Type', 'application/pdf');
    doc.pipe(res);

    // Header
    doc.fontSize(20).font('Helvetica-Bold').text('RENTAL MOBIL', { align: 'center' });
    doc.fontSize(14).font('Helvetica').text('Laporan Data Reservasi', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).text(`Tanggal Cetak: ${formatTanggal(new Date())}`, { align: 'center' });
    doc.moveDown(1);

    // Garis
    doc.moveTo(50, doc.y).lineTo(780, doc.y).stroke();
    doc.moveDown(0.5);

    // Header tabel
    const colWidths = [30, 100, 120, 100, 90, 90, 100, 80];
    const headers = ['No', 'Pelanggan', 'Mobil', 'Tgl Sewa', 'Tgl Kembali', 'Total Biaya', 'Status', 'Pembayaran'];
    let x = 50;
    const headerY = doc.y;

    doc.fontSize(9).font('Helvetica-Bold');
    headers.forEach((header, i) => {
      doc.text(header, x, headerY, { width: colWidths[i], align: 'center' });
      x += colWidths[i];
    });

    doc.moveDown(0.5);
    doc.moveTo(50, doc.y).lineTo(780, doc.y).stroke();
    doc.moveDown(0.3);

    // Isi tabel
    doc.fontSize(8).font('Helvetica');
    reservasi.forEach((r, index) => {
      if (doc.y > 520) {
        doc.addPage();
        doc.y = 50;
      }

      x = 50;
      const rowY = doc.y;
      const rowData = [
        String(index + 1),
        r.pelanggan?.user?.nama || '-',
        r.mobil ? `${r.mobil.merk} ${r.mobil.tipe}` : '-',
        formatTanggal(r.tgl_sewa),
        formatTanggal(r.tgl_kembali),
        formatRupiah(r.total_biaya),
        r.status_reservasi,
        r.pembayaran?.status_bayar || '-'
      ];

      rowData.forEach((cell, i) => {
        doc.text(cell, x, rowY, { width: colWidths[i], align: i === 5 ? 'right' : 'center' });
        x += colWidths[i];
      });

      doc.moveDown(0.5);

      // Garis bawah baris
      doc.moveTo(50, doc.y).lineTo(780, doc.y).stroke('#cccccc');
      doc.moveDown(0.2);
    });

    // Total pendapatan
    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(780, doc.y).stroke();
    doc.moveDown(0.5);
    doc.fontSize(11).font('Helvetica-Bold')
      .text(`Total Pendapatan (Terverifikasi): ${formatRupiah(totalPendapatan)}`, { align: 'right' });

    doc.end();
  } catch (error) {
    console.error('Export PDF error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan saat export PDF.', error: error.message });
  }
};

module.exports = { exportExcel, exportPDF };
