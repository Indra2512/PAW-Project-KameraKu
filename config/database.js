const { Pool } = require('pg');
const config = require('./index');

const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
});

pool.on('error', (err) => {
  console.error('Error tidak terduga pada pool PostgreSQL:', err.message);
});

async function initDatabase() {
  let client;
  try {
    client = await pool.connect();
    await client.query('SELECT NOW()');
    console.log(
      `Berhasil terhubung ke PostgreSQL (${config.db.database} di ${config.db.host}:${config.db.port})`
    );

    await client.query(`
      CREATE TABLE IF NOT EXISTS produk (
        id SERIAL PRIMARY KEY,
        nama VARCHAR(150) NOT NULL,
        kategori VARCHAR(100) NOT NULL,
        kompatibilitas VARCHAR(100) DEFAULT 'Universal',
        "hargaSewa" INTEGER NOT NULL CHECK ("hargaSewa" > 0),
        status VARCHAR(20) NOT NULL DEFAULT 'Tersedia' CHECK (status IN ('Tersedia', 'Disewa')),
        gambar TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const countResult = await client.query('SELECT COUNT(*)::int AS count FROM produk');
    if (countResult.rows[0].count === 0) {
      await client.query(`
        INSERT INTO produk (nama, kategori, kompatibilitas, "hargaSewa", status, gambar)
        VALUES
          ('Sony Alpha a7 IV', 'Full Frame Mirrorless', 'Sony E-Mount', 350000, 'Tersedia', 'https://placehold.co/600x400/4338ca/white?text=Sony+Alpha+a7+IV'),
          ('Canon EOS R6 Mark II', 'Full Frame Mirrorless', 'Canon RF-Mount', 300000, 'Tersedia', 'https://placehold.co/600x400/4338ca/white?text=Canon+EOS+R6+II'),
          ('Sony FE 24-70mm f/2.8 GM II', 'Lensa', 'Sony E-Mount', 250000, 'Tersedia', 'https://placehold.co/600x400/4338ca/white?text=Sony+24-70mm'),
          ('Sigma 85mm f/1.4 DG DN Art', 'Lensa', 'Sony E-Mount', 200000, 'Disewa', 'https://placehold.co/600x400/4338ca/white?text=Sigma+85mm')
      `);
      console.log('Data awal produk KameraKu berhasil dimasukkan ke PostgreSQL.');
    }
  } catch (err) {
    console.error('Gagal inisialisasi PostgreSQL:', err.message);
  } finally {
    if (client) {
      client.release();
    }
  }
}

if (process.env.NODE_ENV !== 'test') {
  initDatabase();
}

module.exports = pool;