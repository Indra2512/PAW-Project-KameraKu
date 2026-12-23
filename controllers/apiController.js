const pool = require('../config/database');
const ProductModel = require('../models/productModel');
const BookingModel = require('../models/bookingModel');
const { successResponse } = require('../utils/responseHandler');
const { notifyNewBooking } = require('../services/telegramServices');

const errorResponse = (res, statusCode, message) =>
  res.status(statusCode).json({ success: false, message });

const getStatus = (req, res) =>
  successResponse(res, 200, 'Status aplikasi berhasil diambil', {
    status: 'Online',
    timestamp: new Date().toISOString(),
  });

// --- AUTH LOGIN ADMIN & USER ---
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return errorResponse(res, 400, 'Email dan password wajib diisi');
    }
    const { rows } = await pool.query(
      'SELECT id, nama, email, role FROM users WHERE LOWER(email) = LOWER($1) AND password = $2',
      [email.trim(), password]
    );
    if (!rows[0]) {
      return errorResponse(res, 401, 'Email atau password salah');
    }
    return successResponse(res, 200, `Login berhasil sebagai ${rows[0].role}`, rows[0]);
  } catch (err) {
    console.error('Error login:', err);
    return errorResponse(res, 500, 'Gagal memproses login');
  }
};

// --- A. MANAJEMEN INVENTARIS (PRODUK) ---
const getProducts = async (req, res) => {
  try {
    const products = await ProductModel.getAll(req.query);
    return successResponse(res, 200, 'Data inventaris berhasil diambil', products);
  } catch (err) {
    console.error('Error getProducts:', err);
    return errorResponse(res, 500, 'Gagal mengambil data produk');
  }
};

const getProductById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const product = await ProductModel.getById(id);
    if (!product) return errorResponse(res, 404, 'Produk tidak ditemukan');
    return successResponse(res, 200, 'Detail produk berhasil diambil', product);
  } catch (err) {
    return errorResponse(res, 500, 'Gagal mengambil detail produk');
  }
};

const createProduct = async (req, res) => {
  try {
    const { nama, kategori, kompatibilitas, hargaSewa, jumlah_unit, status, sku, gambar } = req.body;
    if (!nama || !kategori || Number(hargaSewa) <= 0) {
      return errorResponse(res, 400, 'Nama, kategori, dan harga sewa (> 0) wajib diisi');
    }
    const allowedStatus = ['Tersedia', 'Disewa', 'Maintenance'];
    const finalStatus = allowedStatus.includes(status) ? status : 'Tersedia';

    const created = await ProductModel.create({
      nama,
      kategori,
      kompatibilitas,
      hargaSewa,
      jumlah_unit: jumlah_unit ?? 1,
      status: finalStatus,
      sku,
      gambar,
    });
    return successResponse(res, 201, 'Inventaris berhasil ditambahkan', created);
  } catch (err) {
    console.error('Error createProduct:', err);
    return errorResponse(res, 500, 'Gagal menambahkan produk');
  }
};

const updateProduct = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await ProductModel.getById(id);
    if (!existing) return errorResponse(res, 404, 'Produk tidak ditemukan');

    const { nama, kategori, kompatibilitas, hargaSewa, jumlah_unit, status, sku, gambar } = req.body;
    const allowedStatus = ['Tersedia', 'Disewa', 'Maintenance'];
    if (status && !allowedStatus.includes(status)) {
      return errorResponse(res, 400, 'Status harus Tersedia, Disewa, atau Maintenance');
    }

    const updated = await ProductModel.update(id, {
      nama,
      kategori,
      kompatibilitas,
      hargaSewa,
      jumlah_unit,
      status,
      sku,
      gambar,
    });
    return successResponse(res, 200, 'Data inventaris berhasil diperbarui', updated);
  } catch (err) {
    console.error('Error updateProduct:', err);
    return errorResponse(res, 500, 'Gagal memperbarui produk');
  }
};

const deleteProduct = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const removed = await ProductModel.remove(id);
    if (!removed) return errorResponse(res, 404, 'Produk tidak ditemukan');
    return successResponse(res, 200, 'Produk berhasil dihapus', { id });
  } catch (err) {
    console.error('Error deleteProduct:', err);
    return errorResponse(res, 500, 'Gagal menghapus produk');
  }
};

// --- B & C. MANAJEMEN PEMESANAN & KETERSEDIAAN KALENDER ---
const getBookings = async (req, res) => {
  try {
    const bookings = await BookingModel.getAll();
    return successResponse(res, 200, 'Daftar pemesanan berhasil diambil', bookings);
  } catch (err) {
    console.error('Error getBookings:', err);
    return errorResponse(res, 500, 'Gagal mengambil daftar pemesanan');
  }
};

const createBooking = async (req, res) => {
  try {

    if (req.body.role === 'admin') {
      return errorResponse(res, 403, 'Akun admin tidak diperbolehkan mengajukan pemesanan penyewa');
    }
    const { produk_id, nama_penyewa, tanggal_mulai, tanggal_selesai, jumlah_sewa = 1 } = req.body;
    if (!produk_id || !nama_penyewa || !tanggal_mulai || !tanggal_selesai) {
      return errorResponse(res, 400, 'Alat, nama penyewa, tanggal mulai, dan tanggal selesai wajib diisi');
    }
    if (tanggal_selesai < tanggal_mulai) {
      return errorResponse(res, 400, 'Tanggal selesai tidak boleh sebelum tanggal mulai');
    }

    const product = await ProductModel.getById(Number(produk_id));
    if (!product) return errorResponse(res, 404, 'Alat tidak ditemukan');
    if (product.status === 'Maintenance') {
      return errorResponse(res, 409, 'Unit sedang dalam status Maintenance dan tidak dapat disewa');
    }

    const terpakai = await BookingModel.countOverlappingConfirmed(
      product.id,
      tanggal_mulai,
      tanggal_selesai
    );
    const sisaUnit = Number(product.jumlah_unit || 1) - terpakai;
    if (Number(jumlah_sewa) > sisaUnit) {
      return errorResponse(
        res,
        409,
        `Slot tanggal penuh (double booking dicegah). Sisa unit tersedia: ${Math.max(0, sisaUnit)}`
      );
    }

    const booking = await BookingModel.create({
      produk_id: product.id,
      nama_penyewa,
      tanggal_mulai,
      tanggal_selesai,
      jumlah_sewa,
    });

const startDate = new Date(tanggal_mulai);
    const endDate = new Date(tanggal_selesai);
    const diffDays =
      Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())
        ? 1
        : Math.max(1, Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1);
    const hargaPerHari = Number(product.hargaSewa ?? product.hargasewa ?? 0);
    const estimasiTotal =
      booking.total_harga ?? booking.totalPrice ?? hargaPerHari * Number(jumlah_sewa || 1) * diffDays;

    notifyNewBooking({
      id: booking.id ?? booking.kode_booking ?? '-',
      customerName: booking.nama_penyewa ?? nama_penyewa,
      productName: product.nama ?? '-',
      quantity: booking.jumlah_sewa ?? jumlah_sewa ?? 1,
      totalPrice: estimasiTotal,
      status: booking.status ?? booking.status_pesanan ?? 'Menunggu konfirmasi admin',
    }).catch((err) => {
      console.error('[Telegram] Gagal kirim notifikasi pemesanan:', err.message);
    });

    return successResponse(res, 201, 'Pemesanan berhasil dibuat dan menunggu konfirmasi admin', booking);
  } catch (err) {
    console.error('Error createBooking:', err);
    return errorResponse(res, 500, 'Gagal membuat pemesanan');
  }
};

const updateBookingStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status_pesanan } = req.body;
    const allowed = ['Menunggu', 'Dikonfirmasi', 'Selesai', 'Dibatalkan'];
    if (!allowed.includes(status_pesanan)) {
      return errorResponse(res, 400, 'Status pemesanan tidak valid');
    }

    const booking = await BookingModel.getById(id);
    if (!booking) return errorResponse(res, 404, 'Pemesanan tidak ditemukan');

    const product = await ProductModel.getById(booking.produk_id);
    if (!product) return errorResponse(res, 404, 'Produk terkait tidak ditemukan');

    // Saat admin mengonfirmasi, cek ulang kapasitas tanggal & blokir unit jika seluruh stok terpakai
    if (status_pesanan === 'Dikonfirmasi') {
      if (product.status === 'Maintenance') {
        return errorResponse(res, 409, 'Unit sedang Maintenance, tidak bisa dikonfirmasi');
      }
      const terpakai = await BookingModel.countOverlappingConfirmed(
        product.id,
        booking.tanggal_mulai,
        booking.tanggal_selesai,
        booking.id
      );
      if (terpakai + Number(booking.jumlah_sewa) > Number(product.jumlah_unit || 1)) {
        return errorResponse(res, 409, 'Bentrok jadwal! Unit sudah terblokir pada tanggal tersebut.');
      }

      if (terpakai + Number(booking.jumlah_sewa) >= Number(product.jumlah_unit || 1)) {
        await ProductModel.update(product.id, { status: 'Disewa' });
      }
    }

    // Saat pemesanan Selesai atau Dibatalkan, buka kembali tanggal & kembalikan status jika tidak Maintenance
    if ((status_pesanan === 'Selesai' || status_pesanan === 'Dibatalkan') && product.status !== 'Maintenance') {
      await ProductModel.update(product.id, { status: 'Tersedia' });
    }

    const updated = await BookingModel.updateStatus(id, status_pesanan);
    return successResponse(res, 200, `Status pemesanan diperbarui menjadi ${status_pesanan}`, updated);
  } catch (err) {
    console.error('Error updateBookingStatus:', err);
    return errorResponse(res, 500, 'Gagal memperbarui status pemesanan');
  }
};

module.exports = {
  getStatus,
  login,
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getBookings,
  createBooking,
  updateBookingStatus,
};