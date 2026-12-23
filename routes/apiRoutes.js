const express = require('express');
const router = express.Router();
const apiController = require('../controllers/apiController');

router.get('/status', apiController.getStatus);
router.post('/auth/login', apiController.login);

// A. Manajemen Inventaris
router.get('/produk', apiController.getProducts);
router.get('/produk/:id', apiController.getProductById);
router.post('/produk', apiController.createProduct);
router.put('/produk/:id', apiController.updateProduct);
router.delete('/produk/:id', apiController.deleteProduct);

// B & C. Manajemen Pemesanan & Kalender Ketersediaan
router.get('/pemesanan', apiController.getBookings);
router.post('/pemesanan', apiController.createBooking);
router.put('/pemesanan/:id/status', apiController.updateBookingStatus);


module.exports = router;