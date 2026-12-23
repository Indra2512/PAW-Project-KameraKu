const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

function isTelegramConfigured() {
  return Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID);
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatRupiah(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return amount || "-";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

async function callTelegramApi(method, payload = {}, token = TELEGRAM_BOT_TOKEN) {
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN belum dikonfigurasi");
  }

  const url = `https://api.telegram.org/bot${token}/${method}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.description || `Telegram API error (${response.status})`);
  }

  return data.result;
}

async function sendTelegramMessage(text, chatId = TELEGRAM_CHAT_ID, options = {}) {
  if (!chatId) {
    throw new Error("TELEGRAM_CHAT_ID belum dikonfigurasi");
  }

  return callTelegramApi("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: options.parseMode,
    disable_web_page_preview: true,
  });
}

function formatBookingNotification(booking = {}) {
  const lines = [
    "<b>PENGAJUAN SEWA BARU - KAMERAKU</b>",
    "",
    `ID Sewa: <code>${escapeHtml(booking.id ?? "-")}</code>`,
    `Penyewa: ${escapeHtml(booking.customerName ?? "-")}`,
    `Unit/Kamera: ${escapeHtml(booking.productName ?? "-")}`,
    `Jumlah: ${escapeHtml(booking.quantity ?? 1)} unit`,
    `Total: ${escapeHtml(formatRupiah(booking.totalPrice))}`,
    `Status: ${escapeHtml(booking.status ?? "Berhasil diajukan")}`,
  ];

  return lines.join("\n");
}

async function notifyNewBooking(booking) {
  if (!isTelegramConfigured()) {
    console.warn("[Telegram] Notifikasi dilewati: TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID kosong.");
    return false;
  }

  try {
    await sendTelegramMessage(formatBookingNotification(booking), TELEGRAM_CHAT_ID, {
      parseMode: "HTML",
    });
    return true;
  } catch (err) {
    console.error("[Telegram] Gagal mengirim notifikasi:", err.message);
    return false;
  }
}

module.exports = {
  isTelegramConfigured,
  escapeHtml,
  formatRupiah,
  callTelegramApi,
  sendTelegramMessage,
  formatBookingNotification,
  notifyNewBooking,
};