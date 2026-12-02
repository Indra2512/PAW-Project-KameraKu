const ProductModel = require('../models/productModel');

async function renderHomePage(req, res) {
  try {
    const products = await ProductModel.getAll();
    return res.render('index', {
      title: 'KameraKu — Katalog & Sewa Kamera Lensa',
      products,
    });
  } catch (err) {
    console.error('Gagal merender halaman utama:', err);
    return res.status(500).render('index', {
      title: 'KameraKu — Katalog & Sewa Kamera Lensa',
      products: [],
    });
  }
}

module.exports = {
  renderHomePage,
};