const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Reservasi = sequelize.define('Reservasi', {
    id_reservasi: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    id_pelanggan: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    id_mobil: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    tgl_sewa: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    tgl_kembali: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    total_biaya: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false
    },
    status_reservasi: {
      type: DataTypes.ENUM(
        'pending',
        'menunggu_pembayaran',
        'dibayar',
        'dikonfirmasi',
        'selesai',
        'dibatalkan'
      ),
      defaultValue: 'pending'
    }
  }, {
    tableName: 'reservasi',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Reservasi;
};
