const { Pelanggan, User, Reservasi } = require('../models');

// Get semua pelanggan
const getAllPelanggan = async (req, res) => {
  try {
    const pelanggan = await Pelanggan.findAll({
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id_user', 'nama', 'email', 'role', 'created_at']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    return res.status(200).json({ message: 'Data pelanggan berhasil diambil.', data: pelanggan });
  } catch (error) {
    console.error('Get all pelanggan error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Get pelanggan by ID
const getPelangganById = async (req, res) => {
  try {
    const { id } = req.params;

    const pelanggan = await Pelanggan.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id_user', 'nama', 'email', 'role', 'created_at']
        }
      ]
    });

    if (!pelanggan) {
      return res.status(404).json({ message: 'Pelanggan tidak ditemukan.' });
    }

    return res.status(200).json({ message: 'Data pelanggan berhasil diambil.', data: pelanggan });
  } catch (error) {
    console.error('Get pelanggan by ID error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Update pelanggan
const updatePelanggan = async (req, res) => {
  try {
    const { id } = req.params;
    const { alamat, no_hp, nik, nama, email } = req.body;

    const pelanggan = await Pelanggan.findByPk(id, {
      include: [{ model: User, as: 'user' }]
    });

    if (!pelanggan) {
      return res.status(404).json({ message: 'Pelanggan tidak ditemukan.' });
    }

    // Update data user jika ada
    if (nama || email) {
      if (email && email !== pelanggan.user.email) {
        const existing = await User.findOne({ where: { email } });
        if (existing) {
          return res.status(400).json({ message: 'Email sudah digunakan.' });
        }
      }
      await pelanggan.user.update({ nama, email });
    }

    await pelanggan.update({ alamat, no_hp, nik });

    const updated = await Pelanggan.findByPk(id, {
      include: [{ model: User, as: 'user', attributes: ['id_user', 'nama', 'email'] }]
    });

    return res.status(200).json({ message: 'Pelanggan berhasil diperbarui.', data: updated });
  } catch (error) {
    console.error('Update pelanggan error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Hapus pelanggan
const deletePelanggan = async (req, res) => {
  try {
    const { id } = req.params;

    const pelanggan = await Pelanggan.findByPk(id, {
      include: [{ model: User, as: 'user' }]
    });

    if (!pelanggan) {
      return res.status(404).json({ message: 'Pelanggan tidak ditemukan.' });
    }

    // Hapus user (akan cascade ke pelanggan jika ada setting)
    await pelanggan.user.destroy();

    return res.status(200).json({ message: 'Pelanggan berhasil dihapus.' });
  } catch (error) {
    console.error('Delete pelanggan error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

module.exports = { getAllPelanggan, getPelangganById, updatePelanggan, deletePelanggan };
