const { GoogleGenAI } = require('@google/genai');

const apiKey = process.env.GEMINI_API_KEY;
const modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

let aiClient = null;
if (apiKey && apiKey.trim() !== '') {
  aiClient = new GoogleGenAI({ apiKey: apiKey.trim() });
}

module.exports = {
  aiClient,
  modelName,
};