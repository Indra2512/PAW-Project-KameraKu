const {
  callTelegramApi,
  sendTelegramMessage,
  escapeHtml,
  formatRupiah,
} = require("./telegramServices");

function createTelegramPoller({ getStockList, adminChatId } = {}) {
  let offset = 0;
  let running = false;
  let stopRequested = false;

  function isAdmin(chatId) {
    if (!adminChatId) return true;
    return String(chatId) === String(adminChatId);
  }

  async function handleCommand(message) {
    const chatId = message?.chat?.id;
    const rawText = (message?.text || "").trim();
    if (!chatId || !rawText) return;

    const command = rawText.split(/\s+/)[0].split("@")[0].toLowerCase();

    if (command === "/start") {
      const text = [
        "<b>KameraKu Admin Bot</b>",
        "",
        "Perintah yang tersedia:",
        "• /start — Informasi bot",
        "• /stok — Lihat daftar stok kamera & lensa (khusus admin)",
      ].join("\n");

      await sendTelegramMessage(text, chatId, { parseMode: "HTML" });
      return;
    }

    if (command === "/stok") {
      if (!isAdmin(chatId)) {
        await sendTelegramMessage("Maaf, perintah /stok hanya dapat diakses oleh admin.", chatId);
        return;
      }

      if (typeof getStockList !== "function") {
        await sendTelegramMessage("Sumber data stok belum terhubung ke aplikasi.", chatId);
        return;
      }

      try {
        const items = await getStockList();
        if (!Array.isArray(items) || items.length === 0) {
          await sendTelegramMessage("Belum ada data stok unit yang tersedia.", chatId);
          return;
        }

        const lines = ["<b>Stok Unit KameraKu Saat Ini:</b>", ""];
        items.forEach((item, index) => {
          const name = escapeHtml(item.name ?? item.nama ?? "Unit");
          const stock = escapeHtml(item.stock ?? item.stok ?? 0);
          const status = escapeHtml(item.status ?? "");
          const price = escapeHtml(formatRupiah(item.price ?? item.harga_sewa ?? 0));
          const statusPart = status ? ` | ${status}` : "";
          lines.push(`${index + 1}. <b>${name}</b> — Stok: ${stock}${statusPart} | ${price}/hari`);
        });

        await sendTelegramMessage(lines.join("\n"), chatId, { parseMode: "HTML" });
      } catch (err) {
        console.error("[Telegram Polling] Gagal mengambil stok:", err.message);
        await sendTelegramMessage("Gagal mengambil data stok dari server KameraKu.", chatId);
      }
      return;
    }

    if (rawText.startsWith("/")) {
      await sendTelegramMessage("Perintah tidak dikenali. Ketik /start untuk melihat daftar perintah.", chatId);
    }
  }

  async function loop() {
    if (running) return;
    running = true;
    stopRequested = false;

    // Bersihkan webhook jika sebelumnya pernah terpasang agar getUpdates/long polling tidak bentrok
    try {
      await callTelegramApi("deleteWebhook", { drop_pending_updates: false });
    } catch (err) {
      console.warn("[Telegram Polling] deleteWebhook dilewati:", err.message);
    }

    while (!stopRequested) {
      try {
        const updates = await callTelegramApi("getUpdates", {
          offset,
          timeout: 25,
          allowed_updates: ["message"],
        });

        if (Array.isArray(updates)) {
          for (const update of updates) {
            offset = update.update_id + 1;
            if (update.message) {
              await handleCommand(update.message);
            }
          }
        }
      } catch (err) {
        console.error("[Telegram Polling] Error:", err.message);
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }

    running = false;
  }

  function start() {
    if (!process.env.TELEGRAM_BOT_TOKEN) {
      console.warn("[Telegram Polling] Nonaktif: TELEGRAM_BOT_TOKEN tidak ditemukan.");
      return;
    }
    loop();
  }

  function stop() {
    stopRequested = true;
  }

  return { start, stop };
}

function startTelegramPolling(options) {
  const poller = createTelegramPoller(options);
  poller.start();
  return poller;
}

module.exports = { createTelegramPoller, startTelegramPolling };