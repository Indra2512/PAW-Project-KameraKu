const pool = require('../config/database');

const BookingModel = {
  async getAll() {
    const sql = `
      SELECT
        b.id,
        b.produk_id,
        p.nama AS nama_produk,
        p.kategori,
        p.kompatibilitas,
        p.jumlah_unit AS total_unit,
        b.nama_penyewa,
        TO_CHAR(b.tanggal_mulai, 'YYYY-MM-DD') AS tanggal_mulai,
        TO_CHAR(b.tanggal_selesai, 'YYYY-MM-DD') AS tanggal_selesai,
        b.jumlah_sewa,
        b.status_pesanan
      FROM pemesanan b
      JOIN produk p ON p.id = b.produk_id
      ORDER BY b.tanggal_mulai ASC, b.id DESC
    `;
    const { rows } = await pool.query(sql);
    return rows;
  },

  async getById(id) {
    const { rows } = await pool.query('SELECT * FROM pemesanan WHERE id = $1', [id]);
    return rows[0] || null;
  },

  // Cek total unit yang sudah Dikonfirmasi pada rentang tanggal bertabrakan (anti double-booking)
  async countOverlappingConfirmed(produkId, tanggalMulai, tanggalSelesai, excludeBookingId = null) {
    const params = [produkId, tanggalMulai, tanggalSelesai];
    let excludeSql = '';
    if (excludeBookingId) {
      params.push(excludeBookingId);
      excludeSql = `AND id <> $4`;
    }

    const sql = `
      SELECT COALESCE(SUM(jumlah_sewa), 0)::int AS terpakai
      FROM pemesanan
      WHERE produk_id = $1
        AND status_pesanan = 'Dikonfirmasi'
        AND tanggal_mulai <= $3::date
        AND tanggal_selesai >= $2::date
        ${excludeSql}
    `;
    const { rows } = await pool.query(sql, params);
    return rows[0].terpakai;
  },

  async create({ produk_id, nama_penyewa, tanggal_mulai, tanggal_selesai, jumlah_sewa = 1 }) {
    const sql = `
      INSERT INTO pemesanan (produk_id, nama_penyewa, tanggal_mulai, tanggal_selesai, jumlah_sewa, status_pesanan)
      VALUES ($1, $2, $3, $4, $5, 'Menunggu')
      RETURNING id, produk_id, nama_penyewa,
        TO_CHAR(tanggal_mulai, 'YYYY-MM-DD') AS tanggal_mulai,
        TO_CHAR(tanggal_selesai, 'YYYY-MM-DD') AS tanggal_selesai,
        jumlah_sewa, status_pesanan
    `;
    const { rows } = await pool.query(sql, [
      produk_id,
      nama_penyewa.trim(),
      tanggal_mulai,
      tanggal_selesai,
      Number(jumlah_sewa),
    ]);
    return rows[0];
  },

  async updateStatus(id, status_pesanan) {
    const sql = `
      UPDATE pemesanan
      SET status_pesanan = $1
      WHERE id = $2
      RETURNING id, produk_id, nama_penyewa,
        TO_CHAR(tanggal_mulai, 'YYYY-MM-DD') AS tanggal_mulai,
        TO_CHAR(tanggal_selesai, 'YYYY-MM-DD') AS tanggal_selesai,
        jumlah_sewa, status_pesanan
    `;
    const { rows } = await pool.query(sql, [status_pesanan, id]);
    return rows[0] || null;
  },
};

module.exports = BookingModel;