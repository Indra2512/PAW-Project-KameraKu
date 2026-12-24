require('dotenv').config();

const path = require('path');
const express = require('express');
const config = require('./config');
require('./config/database');

const ProductModel = require('./models/productModel');
const { startTelegramPolling } = require('./services/telegramBotPolling');

const loggerMiddleware = require('./middlewares/loggerMiddleware');
const viewRoutes = require('./routes/viewRoutes');
const apiRoutes = require('./routes/apiRoutes');
const chatRoutes = require('./routes/chat.routes');

const app = express();

// View Engine Setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middlewares
app.use(loggerMiddleware);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/', viewRoutes);
app.use('/api', apiRoutes);
app.use('/api', chatRoutes);

// 404 Handler
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'Endpoint API tidak ditemukan' });
  }
  return res.status(404).send('Halaman tidak ditemukan');
});

function initTelegramBot() {
  if (process.env.NODE_ENV === 'test') return;
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.warn('[Telegram] TELEGRAM_BOT_TOKEN belum diatur, polling dilewati.');
    return;
  }

  startTelegramPolling({
    adminChatId: process.env.TELEGRAM_CHAT_ID,
    getStockList: async () => {
      const rows = await ProductModel.getAll();

      return (rows || []).map((row) => ({
        name: row.nama ?? 'Unit Kamera',
        stock: row.jumlah_unit ?? 0,
        status: row.status ?? (Number(row.jumlah_unit ?? 0) > 0 ? 'Tersedia' : 'Disewa'),
        price: row.hargaSewa ?? row.hargasewa ?? 0,
      }));
    },
  });
}

if (process.env.NODE_ENV !== 'test') {
  app.listen(config.port, () => {
    console.log(`Server ${config.appName} berjalan pada http://localhost:${config.port}`);
    initTelegramBot();
  });
}

module.exports = app;