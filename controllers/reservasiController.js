const { Reservasi, Mobil, Pelanggan, User, Pembayaran, sequelize } = require('../models');
const { Op } = require('sequelize');

// Hitung jumlah hari
const hitungHari = (tgl_sewa, tgl_kembali) => {
  const start = new Date(tgl_sewa);
  const end = new Date(tgl_kembali);
  const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  return diff;
};

// Get semua reservasi (admin)
const getAllReservasi = async (req, res) => {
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

    return res.status(200).json({ message: 'Data reservasi berhasil diambil.', data: reservasi });
  } catch (error) {
    console.error('Get all reservasi error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Get reservasi milik pelanggan sendiri
const getMyReservasi = async (req, res) => {
  try {
    const pelanggan = await Pelanggan.findOne({ where: { id_user: req.user.id_user } });
    if (!pelanggan) {
      return res.status(404).json({ message: 'Data pelanggan tidak ditemukan.' });
    }

    const reservasi = await Reservasi.findAll({
      where: { id_pelanggan: pelanggan.id_pelanggan },
      include: [
        { model: Mobil, as: 'mobil' },
        { model: Pembayaran, as: 'pembayaran' }
      ],
      order: [['created_at', 'DESC']]
    });

    return res.status(200).json({ message: 'Reservasi saya berhasil diambil.', data: reservasi });
  } catch (error) {
    console.error('Get my reservasi error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Get reservasi by ID
const getReservasiById = async (req, res) => {
  try {
    const { id } = req.params;

    const reservasi = await Reservasi.findByPk(id, {
      include: [
        {
          model: Pelanggan,
          as: 'pelanggan',
          include: [{ model: User, as: 'user', attributes: ['nama', 'email'] }]
        },
        { model: Mobil, as: 'mobil' },
        { model: Pembayaran, as: 'pembayaran' }
      ]
    });

    if (!reservasi) {
      return res.status(404).json({ message: 'Reservasi tidak ditemukan.' });
    }

    // Pelanggan hanya bisa lihat reservasi sendiri
    if (req.user.role === 'pelanggan') {
      const pelanggan = await Pelanggan.findOne({ where: { id_user: req.user.id_user } });
      if (!pelanggan || reservasi.id_pelanggan !== pelanggan.id_pelanggan) {
        return res.status(403).json({ message: 'Akses ditolak.' });
      }
    }

    return res.status(200).json({ message: 'Data reservasi berhasil diambil.', data: reservasi });
  } catch (error) {
    console.error('Get reservasi by ID error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Buat reservasi baru (dengan transaksi)
const createReservasi = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id_mobil, tgl_sewa, tgl_kembali } = req.body;

    if (!id_mobil || !tgl_sewa || !tgl_kembali) {
      await t.rollback();
      return res.status(400).json({ message: 'id_mobil, tgl_sewa, dan tgl_kembali wajib diisi.' });
    }

    // Validasi tanggal
    const startDate = new Date(tgl_sewa);
    const endDate = new Date(tgl_kembali);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (startDate < today) {
      await t.rollback();
      return res.status(400).json({ message: 'Tanggal sewa tidak boleh kurang dari hari ini.' });
    }

    if (endDate <= startDate) {
      await t.rollback();
      return res.status(400).json({ message: 'Tanggal kembali harus lebih besar dari tanggal sewa.' });
    }

    // Cek mobil tersedia
    const mobil = await Mobil.findByPk(id_mobil, { transaction: t });
    if (!mobil) {
      await t.rollback();
      return res.status(404).json({ message: 'Mobil tidak ditemukan.' });
    }

    if (mobil.status_mobil !== 'tersedia') {
      await t.rollback();
      return res.status(400).json({ message: `Mobil sedang ${mobil.status_mobil}, tidak dapat dipesan.` });
    }

    // Cek bentrok tanggal
    const bentrok = await Reservasi.findOne({
      where: {
        id_mobil,
        status_reservasi: { [Op.notIn]: ['dibatalkan', 'selesai'] },
        [Op.or]: [
          { tgl_sewa: { [Op.between]: [tgl_sewa, tgl_kembali] } },
          { tgl_kembali: { [Op.between]: [tgl_sewa, tgl_kembali] } },
          {
            tgl_sewa: { [Op.lte]: tgl_sewa },
            tgl_kembali: { [Op.gte]: tgl_kembali }
          }
        ]
      },
      transaction: t
    });

    if (bentrok) {
      await t.rollback();
      return res.status(400).json({
        message: 'Mobil sudah dipesan pada tanggal tersebut. Silakan pilih tanggal lain.',
        data: { tgl_bentrok: { tgl_sewa: bentrok.tgl_sewa, tgl_kembali: bentrok.tgl_kembali } }
      });
    }

    // Ambil data pelanggan
    const pelanggan = await Pelanggan.findOne({
      where: { id_user: req.user.id_user },
      transaction: t
    });

    if (!pelanggan) {
      await t.rollback();
      return res.status(404).json({ message: 'Data pelanggan tidak ditemukan.' });
    }

    // Hitung total biaya
    const jumlah_hari = hitungHari(tgl_sewa, tgl_kembali);
    const total_biaya = jumlah_hari * parseFloat(mobil.harga_sewa);

    // Simpan reservasi
    const reservasi = await Reservasi.create({
      id_pelanggan: pelanggan.id_pelanggan,
      id_mobil,
      tgl_sewa,
      tgl_kembali,
      total_biaya,
      status_reservasi: 'menunggu_pembayaran'
    }, { transaction: t });

    // Update status mobil
    await mobil.update({ status_mobil: 'disewa' }, { transaction: t });

    await t.commit();

    return res.status(201).json({
      message: 'Reservasi berhasil dibuat.',
      data: {
        ...reservasi.toJSON(),
        jumlah_hari,
        mobil: { merk: mobil.merk, tipe: mobil.tipe, harga_sewa: mobil.harga_sewa }
      }
    });
  } catch (error) {
    await t.rollback();
    console.error('Create reservasi error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Batalkan reservasi
const cancelReservasi = async (req, res) => {
  try {
    const { id } = req.params;

    const reservasi = await Reservasi.findByPk(id, {
      include: [{ model: Mobil, as: 'mobil' }]
    });

    if (!reservasi) {
      return res.status(404).json({ message: 'Reservasi tidak ditemukan.' });
    }

    // Cek kepemilikan jika pelanggan
    if (req.user.role === 'pelanggan') {
      const pelanggan = await Pelanggan.findOne({ where: { id_user: req.user.id_user } });
      if (!pelanggan || reservasi.id_pelanggan !== pelanggan.id_pelanggan) {
        return res.status(403).json({ message: 'Akses ditolak.' });
      }
    }

    const statusYangBisaDibatalkan = ['pending', 'menunggu_pembayaran'];
    if (!statusYangBisaDibatalkan.includes(reservasi.status_reservasi)) {
      return res.status(400).json({ message: `Reservasi dengan status ${reservasi.status_reservasi} tidak dapat dibatalkan.` });
    }

    await reservasi.update({ status_reservasi: 'dibatalkan' });

    // Kembalikan status mobil
    if (reservasi.mobil) {
      await reservasi.mobil.update({ status_mobil: 'tersedia' });
    }

    return res.status(200).json({ message: 'Reservasi berhasil dibatalkan.', data: reservasi });
  } catch (error) {
    console.error('Cancel reservasi error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Konfirmasi reservasi (admin)
const confirmReservasi = async (req, res) => {
  try {
    const { id } = req.params;

    const reservasi = await Reservasi.findByPk(id);
    if (!reservasi) {
      return res.status(404).json({ message: 'Reservasi tidak ditemukan.' });
    }

    if (reservasi.status_reservasi !== 'dibayar') {
      return res.status(400).json({ message: 'Reservasi hanya dapat dikonfirmasi jika sudah dibayar.' });
    }

    await reservasi.update({ status_reservasi: 'dikonfirmasi' });

    return res.status(200).json({ message: 'Reservasi berhasil dikonfirmasi.', data: reservasi });
  } catch (error) {
    console.error('Confirm reservasi error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Selesaikan reservasi (admin)
const completeReservasi = async (req, res) => {
  try {
    const { id } = req.params;

    const reservasi = await Reservasi.findByPk(id, {
      include: [{ model: Mobil, as: 'mobil' }]
    });

    if (!reservasi) {
      return res.status(404).json({ message: 'Reservasi tidak ditemukan.' });
    }

    if (reservasi.status_reservasi !== 'dikonfirmasi') {
      return res.status(400).json({ message: 'Reservasi hanya dapat diselesaikan jika sudah dikonfirmasi.' });
    }

    await reservasi.update({ status_reservasi: 'selesai' });

    // Kembalikan status mobil
    if (reservasi.mobil) {
      await reservasi.mobil.update({ status_mobil: 'tersedia' });
    }

    return res.status(200).json({ message: 'Reservasi berhasil diselesaikan.', data: reservasi });
  } catch (error) {
    console.error('Complete reservasi error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

module.exports = {
  getAllReservasi,
  getMyReservasi,
  getReservasiById,
  createReservasi,
  cancelReservasi,
  confirmReservasi,
  completeReservasi
};
