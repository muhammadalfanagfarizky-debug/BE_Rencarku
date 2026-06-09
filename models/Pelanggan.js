const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Pelanggan = sequelize.define('Pelanggan', {
    id_pelanggan: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    id_user: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    alamat: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    no_hp: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    nik: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true
    }
  }, {
    tableName: 'pelanggan',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Pelanggan;
};
