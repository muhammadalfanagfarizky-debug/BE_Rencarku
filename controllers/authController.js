const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User, Admin, Pelanggan } = require('../models');

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { id_user: user.id_user, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Register
const register = async (req, res) => {
  try {
    const { nama, email, password, alamat, no_hp, nik } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({ message: 'Nama, email, dan password wajib diisi.' });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Email sudah terdaftar.' });
    }

    // Hash password eksplisit
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      nama,
      email,
      password: hashedPassword,
      role: 'pelanggan'
    });

    await Pelanggan.create({
      id_user: user.id_user,
      alamat: alamat || null,
      no_hp: no_hp || null,
      nik: nik || null
    });

    const token = generateToken(user);

    return res.status(201).json({
      message: 'Registrasi berhasil.',
      token,
      user: {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan saat registrasi.', error: error.message });
  }
};

// Login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi.' });
    }

    const user = await User.findOne({ where: { email: email.trim() } });
    if (!user) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    // Compare password eksplisit
    const isPasswordValid = await bcrypt.compare(password.trim(), user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const token = generateToken(user);

    let profileData = null;
    if (user.role === 'admin') {
      profileData = await Admin.findOne({ where: { id_user: user.id_user } });
    } else {
      profileData = await Pelanggan.findOne({ where: { id_user: user.id_user } });
    }

    return res.status(200).json({
      message: 'Login berhasil.',
      token,
      user: {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        role: user.role,
        profile: profileData
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan saat login.', error: error.message });
  }
};

// Logout
const logout = async (req, res) => {
  return res.status(200).json({ message: 'Logout berhasil.' });
};

// Get Profile
const getProfile = async (req, res) => {
  try {
    const user = req.user;

    let profileData = null;
    if (user.role === 'admin') {
      profileData = await Admin.findOne({ where: { id_user: user.id_user } });
    } else {
      profileData = await Pelanggan.findOne({ where: { id_user: user.id_user } });
    }

    return res.status(200).json({
      message: 'Profil berhasil diambil.',
      data: {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        role: user.role,
        profile: profileData,
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Update Profile
const updateProfile = async (req, res) => {
  try {
    const user = req.user;
    const { nama, alamat, no_hp, nik, jabatan } = req.body;

    if (nama) await user.update({ nama });

    if (user.role === 'pelanggan') {
      await Pelanggan.update(
        { alamat, no_hp, nik },
        { where: { id_user: user.id_user } }
      );
    } else if (user.role === 'admin' && jabatan) {
      await Admin.update(
        { jabatan },
        { where: { id_user: user.id_user } }
      );
    }

    const updatedUser = await User.findByPk(user.id_user);
    let profileData = null;
    if (user.role === 'admin') {
      profileData = await Admin.findOne({ where: { id_user: user.id_user } });
    } else {
      profileData = await Pelanggan.findOne({ where: { id_user: user.id_user } });
    }

    return res.status(200).json({
      message: 'Profil berhasil diperbarui.',
      data: {
        id_user: updatedUser.id_user,
        nama: updatedUser.nama,
        email: updatedUser.email,
        role: updatedUser.role,
        profile: profileData
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

// Change Password
const changePassword = async (req, res) => {
  try {
    const user = req.user;
    const { password_lama, password_baru } = req.body;

    if (!password_lama || !password_baru) {
      return res.status(400).json({ message: 'Password lama dan password baru wajib diisi.' });
    }

    const isValid = await bcrypt.compare(password_lama, user.password);
    if (!isValid) {
      return res.status(400).json({ message: 'Password lama tidak sesuai.' });
    }

    if (password_baru.length < 6) {
      return res.status(400).json({ message: 'Password baru minimal 6 karakter.' });
    }

    const hashedBaru = await bcrypt.hash(password_baru, 10);
    await user.update({ password: hashedBaru });

    return res.status(200).json({ message: 'Password berhasil diubah.' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan.', error: error.message });
  }
};

module.exports = { register, login, logout, getProfile, updateProfile, changePassword };
