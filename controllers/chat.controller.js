const { generateLensRecommendationReply } = require('../services/gemini.service');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const sendChatMessage = async (req, res) => {
  try {
    const reply = await generateLensRecommendationReply(req.sanitizedMessage);
    return successResponse(res, 200, 'Respons AI berhasil dibuat', {
      reply,
    });
  } catch (err) {
    console.error('Error sendChatMessage:', err);
    const status = err.statusCode || 500;
    const msg =
      status === 503
        ? 'Layanan AI belum dikonfigurasi (API Key tidak ditemukan di server).'
        : 'Maaf, Asisten Lensa KameraKu sedang tidak dapat memproses permintaan saat ini.';
    return errorResponse(res, status, msg);
  }
};

module.exports = {
  sendChatMessage,
};