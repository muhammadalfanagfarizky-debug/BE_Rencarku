require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { sequelize } = require('./models');

const app = express();

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // Izinkan semua localhost (port berapapun) dan request tanpa origin (Postman)
    if (!origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.options('*', cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files untuk uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/pelanggan', require('./routes/pelangganRoutes'));
app.use('/api/mobil', require('./routes/mobilRoutes'));
app.use('/api/reservasi', require('./routes/reservasiRoutes'));
app.use('/api/pembayaran', require('./routes/pembayaranRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/export', require('./routes/exportRoutes'));

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'Rental Mobil API Server',
    version: '1.0.0',
    status: 'running'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Terjadi kesalahan pada server', error: err.message });
});

const PORT = process.env.PORT || 5000;

// Koneksi database dan start server
sequelize.authenticate()
  .then(() => {
    console.log('Database terhubung.');
    return sequelize.sync({ alter: false });
  })
  .then(() => {
    const server = app.listen(PORT, () => {
      console.log(`Server berjalan di http://localhost:${PORT}`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        const newPort = parseInt(PORT) + 1;
        console.log(`Port ${PORT} sudah dipakai. Mencoba port ${newPort}...`);
        app.listen(newPort, () => {
          console.log(`Server berjalan di http://localhost:${newPort}`);
          console.log(`⚠️  Update REACT_APP_API_URL di frontend ke http://localhost:${newPort}/api`);
        });
      }
    });
  })
  .catch(err => {
    console.error('Gagal terhubung ke database:', err);
  });

module.exports = app;
