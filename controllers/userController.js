const { User, Admin, Pelanggan } = require('../models');

// Get semua user
const getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      include: [
        { model: Admin, as: 'admin' },
        { model: Pelanggan, as: 'pelanggan' }
      ],
      order: [['created_at', 'DESC']]
    });

    return res.status(200).json({ message: 'Data user berhasil diambil.', data: users });
  } catch (error) {
    console.error('Get all users error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Get user by ID
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
      include: [
        { model: Admin, as: 'admin' },
        { model: Pelanggan, as: 'pelanggan' }
      ]
    });

    if (!user) {
      return res.status(404).json({ message: 'User tidak ditemukan.' });
    }

    return res.status(200).json({ message: 'Data user berhasil diambil.', data: user });
  } catch (error) {
    console.error('Get user by ID error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Update user
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, email, role } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: 'User tidak ditemukan.' });
    }

    // Cek email duplikat
    if (email && email !== user.email) {
      const existing = await User.findOne({ where: { email } });
      if (existing) {
        return res.status(400).json({ message: 'Email sudah digunakan.' });
      }
    }

    await user.update({ nama, email, role });

    const updatedUser = await User.findByPk(id, {
      attributes: { exclude: ['password'] }
    });

    return res.status(200).json({ message: 'User berhasil diperbarui.', data: updatedUser });
  } catch (error) {
    console.error('Update user error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Delete user
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: 'User tidak ditemukan.' });
    }

    // Jangan hapus diri sendiri
    if (req.user.id_user === parseInt(id)) {
      return res.status(400).json({ message: 'Tidak dapat menghapus akun sendiri.' });
    }

    await user.destroy();

    return res.status(200).json({ message: 'User berhasil dihapus.' });
  } catch (error) {
    console.error('Delete user error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
