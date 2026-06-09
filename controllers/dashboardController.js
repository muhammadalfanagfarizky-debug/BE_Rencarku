const { Reservasi, Mobil, Pelanggan, Pembayaran, User, sequelize } = require('../models');
const { Op } = require('sequelize');

// Statistik kartu dashboard
const getStatistik = async (req, res) => {
  try {
    const totalPelanggan = await Pelanggan.count();
    const totalMobil = await Mobil.count();
    const totalReservasi = await Reservasi.count();

    const totalPendapatan = await Pembayaran.sum('jumlah_bayar', {
      where: { status_bayar: 'verified' }
    });

    const reservasiAktif = await Reservasi.count({
      where: { status_reservasi: { [Op.in]: ['dikonfirmasi', 'menunggu_pembayaran', 'dibayar'] } }
    });

    const mobilTersedia = await Mobil.count({ where: { status_mobil: 'tersedia' } });

    return res.status(200).json({
      message: 'Statistik berhasil diambil.',
      data: {
        total_pelanggan: totalPelanggan,
        total_mobil: totalMobil,
        total_reservasi: totalReservasi,
        total_pendapatan: totalPendapatan || 0,
        reservasi_aktif: reservasiAktif,
        mobil_tersedia: mobilTersedia
      }
    });
  } catch (error) {
    console.error('Get statistik error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Reservasi bulanan (12 bulan terakhir)
const getReservasiBulanan = async (req, res) => {
  try {
    const tahun = req.query.tahun || new Date().getFullYear();

    const data = await sequelize.query(`
      SELECT 
        MONTH(created_at) as bulan,
        MONTHNAME(created_at) as nama_bulan,
        COUNT(*) as total
      FROM reservasi
      WHERE YEAR(created_at) = :tahun
      GROUP BY MONTH(created_at), MONTHNAME(created_at)
      ORDER BY bulan ASC
    `, {
      replacements: { tahun },
      type: sequelize.QueryTypes.SELECT
    });

    // Lengkapi 12 bulan
    const bulanNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const result = bulanNames.map((nama, index) => {
      const found = data.find(d => parseInt(d.bulan) === index + 1);
      return { bulan: nama, total: found ? parseInt(found.total) : 0 };
    });

    return res.status(200).json({ message: 'Reservasi bulanan berhasil diambil.', data: result });
  } catch (error) {
    console.error('Get reservasi bulanan error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Pendapatan bulanan
const getPendapatanBulanan = async (req, res) => {
  try {
    const tahun = req.query.tahun || new Date().getFullYear();

    const data = await sequelize.query(`
      SELECT 
        MONTH(p.tanggal_bayar) as bulan,
        SUM(p.jumlah_bayar) as total_pendapatan
      FROM pembayaran p
      WHERE YEAR(p.tanggal_bayar) = :tahun
        AND p.status_bayar = 'verified'
      GROUP BY MONTH(p.tanggal_bayar)
      ORDER BY bulan ASC
    `, {
      replacements: { tahun },
      type: sequelize.QueryTypes.SELECT
    });

    const bulanNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const result = bulanNames.map((nama, index) => {
      const found = data.find(d => parseInt(d.bulan) === index + 1);
      return { bulan: nama, pendapatan: found ? parseFloat(found.total_pendapatan) : 0 };
    });

    return res.status(200).json({ message: 'Pendapatan bulanan berhasil diambil.', data: result });
  } catch (error) {
    console.error('Get pendapatan bulanan error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Distribusi status reservasi
const getStatusReservasi = async (req, res) => {
  try {
    const data = await sequelize.query(`
      SELECT status_reservasi, COUNT(*) as total
      FROM reservasi
      GROUP BY status_reservasi
    `, { type: sequelize.QueryTypes.SELECT });

    return res.status(200).json({ message: 'Status reservasi berhasil diambil.', data });
  } catch (error) {
    console.error('Get status reservasi error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Mobil paling sering disewa
const getMobilTerlaris = async (req, res) => {
  try {
    const data = await sequelize.query(`
      SELECT 
        m.id_mobil,
        m.merk,
        m.tipe,
        m.plat_nomer,
        COUNT(r.id_reservasi) as total_disewa
      FROM mobil m
      LEFT JOIN reservasi r ON m.id_mobil = r.id_mobil
      GROUP BY m.id_mobil, m.merk, m.tipe, m.plat_nomer
      ORDER BY total_disewa DESC
      LIMIT 5
    `, { type: sequelize.QueryTypes.SELECT });

    return res.status(200).json({ message: 'Mobil terlaris berhasil diambil.', data });
  } catch (error) {
    console.error('Get mobil terlaris error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

module.exports = { getStatistik, getReservasiBulanan, getPendapatanBulanan, getStatusReservasi, getMobilTerlaris };
