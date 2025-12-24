import express from 'express';
import axios from 'axios';

const app = express();

const CHAT_ID = process.env.CHAT_ID || "-1007120115025";
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;

// هذا الجزء هو المسؤول عن تشغيل الرابط وجعله أخضر في UptimeRobot
app.get('/', (req, res) => {
  res.send('Bot is Running');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});

// هنا يبدأ كود البوت الخاص بك (تأكد أن الوكيل يضع كود التلجرام تحت هذا السطر)

async function sendSignal(pair: string, price: string, type: "BUY" | "SELL") {
  if (!TELEGRAM_TOKEN) return;
  const message = `🚀 Signal for ${pair}\nType: ${type}\nPrice: ${price}\nTime: ${new Date().toLocaleTimeString()}`;
  try {
    await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      chat_id: CHAT_ID,
      text: message,
    });
  } catch (err) {
    console.error(`Error sending signal for ${pair}:`, err);
  }
}

// مراقبة BTC/USD و ETH/USD
setInterval(async () => {
  const pairs = ["BTC/USD", "ETH/USD"];
  for (const pair of pairs) {
    const mockPrice = (Math.random() * 50000 + 20000).toFixed(2);
    const mockType = Math.random() > 0.5 ? "BUY" : "SELL";
    await sendSignal(pair, mockPrice, mockType);
  }
}, 60000);
