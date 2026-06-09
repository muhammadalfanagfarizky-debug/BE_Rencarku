const { Mobil } = require('../models');
const path = require('path');
const fs = require('fs');

// Get semua mobil
const getAllMobil = async (req, res) => {
  try {
    const { status } = req.query;
    const where = {};

    if (status) where.status_mobil = status;

    const mobil = await Mobil.findAll({
      where,
      order: [['created_at', 'DESC']]
    });

    return res.status(200).json({ message: 'Data mobil berhasil diambil.', data: mobil });
  } catch (error) {
    console.error('Get all mobil error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Get mobil by ID
const getMobilById = async (req, res) => {
  try {
    const { id } = req.params;

    const mobil = await Mobil.findByPk(id);
    if (!mobil) {
      return res.status(404).json({ message: 'Mobil tidak ditemukan.' });
    }

    return res.status(200).json({ message: 'Data mobil berhasil diambil.', data: mobil });
  } catch (error) {
    console.error('Get mobil by ID error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Tambah mobil
const createMobil = async (req, res) => {
  try {
    const { merk, tipe, tahun, plat_nomer, harga_sewa, status_mobil, deskripsi } = req.body;

    if (!merk || !tipe || !tahun || !plat_nomer || !harga_sewa) {
      return res.status(400).json({ message: 'Merk, tipe, tahun, plat nomer, dan harga sewa wajib diisi.' });
    }

    // Cek plat nomer unik
    const existing = await Mobil.findOne({ where: { plat_nomer } });
    if (existing) {
      return res.status(400).json({ message: 'Plat nomer sudah terdaftar.' });
    }

    let foto_mobil = null;
    if (req.file) {
      foto_mobil = '/uploads/mobil/' + req.file.filename;
    }

    const mobil = await Mobil.create({
      merk,
      tipe,
      tahun: parseInt(tahun),
      plat_nomer,
      harga_sewa: parseFloat(harga_sewa),
      status_mobil: status_mobil || 'tersedia',
      foto_mobil,
      deskripsi: deskripsi || null
    });

    return res.status(201).json({ message: 'Mobil berhasil ditambahkan.', data: mobil });
  } catch (error) {
    console.error('Create mobil error:', error.message);
    console.error(error);
    return res.status(500).json({ message: 'Terjadi kesalahan saat menambah mobil.', error: error.message });
  }
};

// Update mobil
const updateMobil = async (req, res) => {
  try {
    const { id } = req.params;
    const { merk, tipe, tahun, plat_nomer, harga_sewa, status_mobil, deskripsi } = req.body;

    const mobil = await Mobil.findByPk(id);
    if (!mobil) {
      return res.status(404).json({ message: 'Mobil tidak ditemukan.' });
    }

    // Cek plat nomer duplikat
    if (plat_nomer && plat_nomer !== mobil.plat_nomer) {
      const existing = await Mobil.findOne({ where: { plat_nomer } });
      if (existing) {
        return res.status(400).json({ message: 'Plat nomer sudah digunakan.' });
      }
    }

    let foto_mobil = mobil.foto_mobil;
    if (req.file) {
      // Hapus foto lama
      if (mobil.foto_mobil) {
        const oldPath = path.join(__dirname, '..', mobil.foto_mobil);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      foto_mobil = '/uploads/mobil/' + req.file.filename;
    }

    await mobil.update({ merk, tipe, tahun, plat_nomer, harga_sewa, status_mobil, foto_mobil, deskripsi });

    return res.status(200).json({ message: 'Mobil berhasil diperbarui.', data: mobil });
  } catch (error) {
    console.error('Update mobil error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Hapus mobil
const deleteMobil = async (req, res) => {
  try {
    const { id } = req.params;

    const mobil = await Mobil.findByPk(id);
    if (!mobil) {
      return res.status(404).json({ message: 'Mobil tidak ditemukan.' });
    }

    // Hapus foto jika ada
    if (mobil.foto_mobil) {
      const filePath = path.join(__dirname, '..', mobil.foto_mobil);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await mobil.destroy();

    return res.status(200).json({ message: 'Mobil berhasil dihapus.' });
  } catch (error) {
    console.error('Delete mobil error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

module.exports = { getAllMobil, getMobilById, createMobil, updateMobil, deleteMobil };
