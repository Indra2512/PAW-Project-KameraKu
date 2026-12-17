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
  const status = err.statusCode || err.status || 500;
  return errorResponse(res, status, err.message || 'Terjadi kesalahan pada server.');
}
};

module.exports = {
  sendChatMessage,
};