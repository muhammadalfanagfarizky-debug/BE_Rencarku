const { Pembayaran, Reservasi, Pelanggan, Mobil, User, sequelize } = require('../models');
const path = require('path');
const fs = require('fs');

// Get semua pembayaran (admin)
const getAllPembayaran = async (req, res) => {
  try {
    const pembayaran = await Pembayaran.findAll({
      include: [
        {
          model: Reservasi,
          as: 'reservasi',
          include: [
            {
              model: Pelanggan,
              as: 'pelanggan',
              include: [{ model: User, as: 'user', attributes: ['nama', 'email'] }]
            },
            { model: Mobil, as: 'mobil', attributes: ['merk', 'tipe', 'plat_nomer'] }
          ]
        }
      ],
      order: [['created_at', 'DESC']]
    });

    return res.status(200).json({ message: 'Data pembayaran berhasil diambil.', data: pembayaran });
  } catch (error) {
    console.error('Get all pembayaran error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Get pembayaran by ID
const getPembayaranById = async (req, res) => {
  try {
    const { id } = req.params;

    const pembayaran = await Pembayaran.findByPk(id, {
      include: [
        {
          model: Reservasi,
          as: 'reservasi',
          include: [
            {
              model: Pelanggan,
              as: 'pelanggan',
              include: [{ model: User, as: 'user', attributes: ['nama', 'email'] }]
            },
            { model: Mobil, as: 'mobil' }
          ]
        }
      ]
    });

    if (!pembayaran) {
      return res.status(404).json({ message: 'Pembayaran tidak ditemukan.' });
    }

    // Cek akses pelanggan
    if (req.user.role === 'pelanggan') {
      const pelanggan = await Pelanggan.findOne({ where: { id_user: req.user.id_user } });
      if (!pelanggan || pembayaran.reservasi.id_pelanggan !== pelanggan.id_pelanggan) {
        return res.status(403).json({ message: 'Akses ditolak.' });
      }
    }

    return res.status(200).json({ message: 'Data pembayaran berhasil diambil.', data: pembayaran });
  } catch (error) {
    console.error('Get pembayaran by ID error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Upload pembayaran (pelanggan)
const uploadPembayaran = async (req, res) => {
  try {
    const { id_reservasi, metode_pembayaran, jumlah_bayar, catatan } = req.body;

    if (!id_reservasi || !metode_pembayaran || !jumlah_bayar) {
      return res.status(400).json({ message: 'id_reservasi, metode_pembayaran, dan jumlah_bayar wajib diisi.' });
    }

    // Cek reservasi
    const reservasi = await Reservasi.findByPk(id_reservasi, {
      include: [{ model: Pelanggan, as: 'pelanggan' }]
    });

    if (!reservasi) {
      return res.status(404).json({ message: 'Reservasi tidak ditemukan.' });
    }

    // Cek kepemilikan - hanya pemilik reservasi
    const pelanggan = await Pelanggan.findOne({ where: { id_user: req.user.id_user } });
    if (!pelanggan || reservasi.id_pelanggan !== pelanggan.id_pelanggan) {
      return res.status(403).json({ message: 'Anda tidak berhak melakukan pembayaran untuk reservasi ini.' });
    }

    if (reservasi.status_reservasi !== 'menunggu_pembayaran') {
      return res.status(400).json({ message: 'Reservasi tidak dalam status menunggu pembayaran.' });
    }

    // Cek apakah sudah ada pembayaran
    const existingPembayaran = await Pembayaran.findOne({ where: { id_reservasi } });
    if (existingPembayaran) {
      return res.status(400).json({ message: 'Pembayaran untuk reservasi ini sudah ada.' });
    }

    let bukti_pembayaran = null;
    if (req.file) {
      bukti_pembayaran = '/uploads/pembayaran/' + req.file.filename;
    }

    const pembayaran = await Pembayaran.create({
      id_reservasi,
      tanggal_bayar: new Date(),
      metode_pembayaran,
      jumlah_bayar,
      bukti_pembayaran,
      status_bayar: 'pending',
      catatan
    });

    // Update status reservasi
    await reservasi.update({ status_reservasi: 'dibayar' });

    return res.status(201).json({ message: 'Pembayaran berhasil diupload.', data: pembayaran });
  } catch (error) {
    console.error('Upload pembayaran error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Verifikasi pembayaran (admin) - menggunakan transaksi
const verifyPembayaran = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;

    const pembayaran = await Pembayaran.findByPk(id, {
      include: [{ model: Reservasi, as: 'reservasi' }],
      transaction: t
    });

    if (!pembayaran) {
      await t.rollback();
      return res.status(404).json({ message: 'Pembayaran tidak ditemukan.' });
    }

    if (pembayaran.status_bayar !== 'pending') {
      await t.rollback();
      return res.status(400).json({ message: 'Pembayaran sudah diproses sebelumnya.' });
    }

    // Update status pembayaran
    await pembayaran.update({ status_bayar: 'verified' }, { transaction: t });

    // Update status reservasi
    await pembayaran.reservasi.update({ status_reservasi: 'dikonfirmasi' }, { transaction: t });

    await t.commit();

    return res.status(200).json({ message: 'Pembayaran berhasil diverifikasi.', data: pembayaran });
  } catch (error) {
    await t.rollback();
    console.error('Verify pembayaran error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Tolak pembayaran (admin)
const rejectPembayaran = async (req, res) => {
  try {
    const { id } = req.params;
    const { catatan } = req.body;

    const pembayaran = await Pembayaran.findByPk(id, {
      include: [{ model: Reservasi, as: 'reservasi' }]
    });

    if (!pembayaran) {
      return res.status(404).json({ message: 'Pembayaran tidak ditemukan.' });
    }

    if (pembayaran.status_bayar !== 'pending') {
      return res.status(400).json({ message: 'Pembayaran sudah diproses sebelumnya.' });
    }

    await pembayaran.update({ status_bayar: 'rejected', catatan });

    // Kembalikan status reservasi ke menunggu_pembayaran
    await pembayaran.reservasi.update({ status_reservasi: 'menunggu_pembayaran' });

    return res.status(200).json({ message: 'Pembayaran berhasil ditolak.', data: pembayaran });
  } catch (error) {
    console.error('Reject pembayaran error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

module.exports = { getAllPembayaran, getPembayaranById, uploadPembayaran, verifyPembayaran, rejectPembayaran };
