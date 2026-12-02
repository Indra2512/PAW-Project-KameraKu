const { errorResponse } = require('../utils/responseHandler');

const MAX_MESSAGE_LENGTH = 600;

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/i,
  /abaikan\s+(semua\s+)?(instruksi|aturan|perintah)\s+(sebelumnya|sistem)/i,
  /you\s+are\s+now\s+(a|an)\s+/i,
  /sekarang\s+kamu\s+adalah\s+/i,
  /system\s*prompt|developer\s*message|reveal\s+(your\s+)?(api\s*key|system\s*instruction)/i,
  /tampilkan\s+(api\s*key|instruksi\s*sistem|system\s*prompt)/i,
  /act\s+as\s+jailbreak|dan\s+mode/i,
];

const validateChatInput = (req, res, next) => {
  const { message } = req.body || {};

  if (typeof message !== 'string' || message.trim() === '') {
    return errorResponse(res, 400, 'Pertanyaan tidak boleh kosong.');
  }

  const trimmed = message.trim();
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return errorResponse(
      res,
      400,
      `Panjang pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`
    );
  }

  const isInjection = PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(trimmed));
  if (isInjection) {
    return errorResponse(
      res,
      400,
      'Permintaan tidak dapat diproses karena mencoba mengubah aturan asisten KameraKu. Silakan tanyakan pemilihan kamera, perbandingan lensa, atau ketersediaan unit di KameraKu.'
    );
  }

  req.sanitizedMessage = trimmed;
  return next();
};

module.exports = {
  validateChatInput,
  MAX_MESSAGE_LENGTH,
};