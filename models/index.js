const { Sequelize } = require('sequelize');
const dbConfig = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const config = dbConfig[env];

const sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  {
    host: config.host,
    port: config.port,
    dialect: config.dialect,
    logging: config.logging,
    timezone: config.timezone || '+07:00',
    dialectOptions: config.dialectOptions || {}
  }
);

// Import semua model
const User       = require('./User')(sequelize);
const Admin      = require('./Admin')(sequelize);
const Pelanggan  = require('./Pelanggan')(sequelize);
const Mobil      = require('./Mobil')(sequelize);
const Reservasi  = require('./Reservasi')(sequelize);
const Pembayaran = require('./Pembayaran')(sequelize);

// ===== RELASI =====
// User hasOne Admin
User.hasOne(Admin, { foreignKey: 'id_user', as: 'admin' });
Admin.belongsTo(User, { foreignKey: 'id_user', as: 'user' });

// User hasOne Pelanggan
User.hasOne(Pelanggan, { foreignKey: 'id_user', as: 'pelanggan' });
Pelanggan.belongsTo(User, { foreignKey: 'id_user', as: 'user' });

// Pelanggan hasMany Reservasi
Pelanggan.hasMany(Reservasi, { foreignKey: 'id_pelanggan', as: 'reservasi' });
Reservasi.belongsTo(Pelanggan, { foreignKey: 'id_pelanggan', as: 'pelanggan' });

// Mobil hasMany Reservasi
Mobil.hasMany(Reservasi, { foreignKey: 'id_mobil', as: 'reservasi' });
Reservasi.belongsTo(Mobil, { foreignKey: 'id_mobil', as: 'mobil' });

// Reservasi hasOne Pembayaran
Reservasi.hasOne(Pembayaran, { foreignKey: 'id_reservasi', as: 'pembayaran' });
Pembayaran.belongsTo(Reservasi, { foreignKey: 'id_reservasi', as: 'reservasi' });

module.exports = {
  sequelize,
  Sequelize,
  User,
  Admin,
  Pelanggan,
  Mobil,
  Reservasi,
  Pembayaran
};
