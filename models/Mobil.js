const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Mobil = sequelize.define('Mobil', {
    id_mobil: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    merk: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    tipe: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    tahun: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    plat_nomer: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    harga_sewa: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false
    },
    status_mobil: {
      type: DataTypes.ENUM('tersedia', 'disewa', 'maintenance'),
      defaultValue: 'tersedia'
    },
    foto_mobil: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    deskripsi: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'mobil',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Mobil;
};
