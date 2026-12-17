const pool = require('../config/database');

const ProductModel = {
  async getAll(filters = {}) {
    let sql = 'SELECT * FROM produk WHERE 1=1';
    const params = [];
    let idx = 1;

    if (filters.kategori) {
      sql += ` AND LOWER(kategori) LIKE LOWER($${idx++})`;
      params.push(`%${filters.kategori}%`);
    }
    if (filters.status) {
      sql += ` AND LOWER(status) = LOWER($${idx++})`;
      params.push(filters.status);
    }
    if (filters.kompatibilitas) {
      sql += ` AND LOWER(kompatibilitas) LIKE LOWER($${idx++})`;
      params.push(`%${filters.kompatibilitas}%`);
    }

    sql += ' ORDER BY id ASC';
    const { rows } = await pool.query(sql, params);
    return rows;
  },

  async getById(id) {
    const { rows } = await pool.query('SELECT * FROM produk WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async create({ nama, kategori, kompatibilitas, hargaSewa, jumlah_unit, status, sku, gambar }) {
    const safeImage =
      gambar && gambar.trim() !== ''
        ? gambar.trim()
        : `https://placehold.co/600x400/4338ca/white?text=${encodeURIComponent(nama)}`;

    const generatedSku =
      sku && sku.trim() !== ''
        ? sku.trim().toUpperCase()
        : nama.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_');

    const unitCount = Math.max(0, Number(jumlah_unit ?? 1));
    const finalStatus = unitCount === 0 && status === 'Tersedia' ? 'Disewa' : (status || 'Tersedia');

    const sql = `
      INSERT INTO produk (nama, kategori, kompatibilitas, "hargaSewa", jumlah_unit, status, sku, gambar)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    const { rows } = await pool.query(sql, [
      nama.trim(),
      kategori.trim(),
      (kompatibilitas || 'Universal').trim(),
      Number(hargaSewa),
      unitCount,
      finalStatus,
      generatedSku,
      safeImage,
    ]);
    return rows[0];
  },

  async update(id, fields) {
    const allowed = ['nama', 'kategori', 'kompatibilitas', 'hargaSewa', 'jumlah_unit', 'status', 'sku', 'gambar'];
    const updates = [];
    const params = [];
    let idx = 1;

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        const col = key === 'hargaSewa' ? '"hargaSewa"' : key;
        updates.push(`${col} = $${idx++}`);
        if (key === 'hargaSewa' || key === 'jumlah_unit') {
          params.push(Number(fields[key]));
        } else {
          params.push(fields[key]);
        }
      }
    }

    if (updates.length === 0) return null;
    params.push(id);

    const { rows } = await pool.query(
      `UPDATE produk SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      params
    );
    return rows[0] || null;
  },

  async remove(id) {
    const { rowCount } = await pool.query('DELETE FROM produk WHERE id = $1', [id]);
    return rowCount > 0;
  },
};

module.exports = ProductModel;