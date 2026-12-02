const express = require('express');
const router = express.Router();
const { validateChatInput } = require('../middlewares/validateChatInput');
const { sendChatMessage } = require('../controllers/chat.controller');

router.post('/chat', validateChatInput, sendChatMessage);

module.exports = router;