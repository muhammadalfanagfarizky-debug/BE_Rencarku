const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Pembayaran = sequelize.define('Pembayaran', {
    id_pembayaran: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    id_reservasi: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    tanggal_bayar: {
      type: DataTypes.DATE,
      allowNull: true
    },
    metode_pembayaran: {
      type: DataTypes.ENUM('transfer', 'ewallet',),
      allowNull: false
    },
    jumlah_bayar: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false
    },
    bukti_pembayaran: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    status_bayar: {
      type: DataTypes.ENUM('pending', 'verified', 'rejected'),
      defaultValue: 'pending'
    },
    catatan: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'pembayaran',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Pembayaran;
};
