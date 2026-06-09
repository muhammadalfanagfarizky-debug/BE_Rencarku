'use strict';

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize } = require('../models');

module.exports = {
  up: async (queryInterface) => {
    const hashedPassword = await bcrypt.hash('password', 10);

    await queryInterface.bulkInsert('users', [
      {
        nama: 'Administrator',
        email: 'admin@gmail.com',
        password: hashedPassword,
        role: 'admin',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        nama: 'Budi Santoso',
        email: 'user@gmail.com',
        password: hashedPassword,
        role: 'pelanggan',
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);

    await queryInterface.bulkInsert('admin', [
      {
        id_user: 1,
        jabatan: 'Super Admin',
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);

    await queryInterface.bulkInsert('pelanggan', [
      {
        id_user: 2,
        alamat: 'Jl. Sudirman No. 1, Jakarta',
        no_hp: '081234567890',
        nik: '3171234567890001',
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete('pembayaran', null, {});
    await queryInterface.bulkDelete('reservasi', null, {});
    await queryInterface.bulkDelete('mobil', null, {});
    await queryInterface.bulkDelete('pelanggan', null, {});
    await queryInterface.bulkDelete('admin', null, {});
    await queryInterface.bulkDelete('users', null, {});
  }
};

// ========== JALANKAN SEEDER ==========
const run = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
    await module.exports.up(sequelize.getQueryInterface());

    // Verifikasi langsung
    const [rows] = await sequelize.query('SELECT email, password FROM users');
    let allValid = true;
    for (const row of rows) {
      const ok = await bcrypt.compare('password', row.password);
      if (!ok) allValid = false;
    }

    if (allValid) {
      console.log('✅ Seeder berhasil! Password terverifikasi.');
      console.log('   admin@gmail.com / password');
      console.log('   user@gmail.com  / password');
    } else {
      console.log('❌ Password tidak cocok setelah seed!');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeder gagal:', error.message);
    process.exit(1);
  }
};

run();
