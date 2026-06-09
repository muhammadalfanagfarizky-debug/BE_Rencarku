const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Buat folder jika belum ada
const createUploadDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// Storage untuk foto mobil
const storageMobil = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/mobil');
    createUploadDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'mobil-' + uniqueSuffix + ext);
  }
});

// Storage untuk bukti pembayaran
const storagePembayaran = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/pembayaran');
    createUploadDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'pembayaran-' + uniqueSuffix + ext);
  }
});

// Filter file gambar
const imageFilter = (req, file, cb) => {
  const allowedExt = /\.(jpeg|jpg|png)$/i;
  const extOk = allowedExt.test(file.originalname);

  if (extOk) {
    return cb(null, true);
  } else {
    cb(new Error('Format file tidak didukung. Hanya jpg, jpeg, png yang diizinkan.'));
  }
};

// Filter file pembayaran (gambar + pdf)
const paymentFilter = (req, file, cb) => {
  const allowedExt = /\.(jpeg|jpg|png|pdf)$/i;
  const extOk = allowedExt.test(file.originalname);

  if (extOk) {
    return cb(null, true);
  } else {
    cb(new Error('Format file tidak didukung. Hanya jpg, jpeg, png, pdf yang diizinkan.'));
  }
};

const uploadMobil = multer({
  storage: storageMobil,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

const uploadPembayaran = multer({
  storage: storagePembayaran,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

module.exports = { uploadMobil, uploadPembayaran };
