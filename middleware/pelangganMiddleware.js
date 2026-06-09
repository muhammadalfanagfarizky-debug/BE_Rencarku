const pelangganMiddleware = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Tidak terautentikasi.' });
  }

  if (req.user.role !== 'pelanggan') {
    return res.status(403).json({ message: 'Akses ditolak. Hanya pelanggan yang diizinkan.' });
  }

  next();
};

module.exports = pelangganMiddleware;
