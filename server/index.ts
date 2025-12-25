import express from 'express';
import axios from 'axios';

const app = express();
const CHAT_ID = "-1003481125064";
const TELEGRAM_TOKEN = "8541985791:AAGpAVlT_ei_hz2KIi1AN3AebofRbnB33qY";

app.get('/', (req, res) => { res.send('Forex Bot - Clean Results'); });
app.listen(process.env.PORT || 5000);

const forexPairs = ["EURUSD", "GBPUSD", "USDJPY", "USDCAD", "AUDUSD"];

async function getMarketData(symbol: string) {
  try {
    const response = await axios.get(`https://api.binance.com/api/v3/klines?symbol=${symbol}T&interval=1m&limit=30`);
    return response.data.map((d: any) => parseFloat(d[4])); 
  } catch (error) { return null; }
}

function calculateRSI(prices: number[]) {
  let gains = 0, losses = 0;
  for (let i = Math.max(1, prices.length - 14); i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff > 0) gains += diff; else losses -= diff;
  }
  const rs = gains / losses;
  return 100 - (100 / (1 + rs));
}

function calculateSMA(prices: number[]) {
  const last20 = prices.slice(-20);
  return last20.reduce((a, b) => a + b, 0) / 20;
}

async function analyzeAndSend() {
  for (const pair of forexPairs) {
    const prices = await getMarketData(pair);
    if (!prices || prices.length < 20) continue;

    const rsi = calculateRSI(prices);
    const sma = calculateSMA(prices);
    const lastPrice = prices[prices.length - 1];

    let type: "call" | "put" | null = null;

    // استراتيجية تقاطع السعر مع المتوسط المتحرك + تشبع RSI
    if (lastPrice > sma && rsi < 40) type = "call";
    else if (lastPrice < sma && rsi > 60) type = "put";

    if (type) {
      const entryPrice = lastPrice;
      const now = new Date();
      const algeriaTime = new Date(now.toLocaleString("en-US", {timeZone: "Africa/Algiers"}));
      algeriaTime.setMinutes(algeriaTime.getMinutes() + 1);
      const entryTime = algeriaTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });

      const message = `💳 ${pair.slice(0,3)}/${pair.slice(3)}\n🔥 M1\n⌛ ${entryTime}\n${type === 'put' ? '🔽 put' : '🔼 call'}\n\n🚦 Tend: ${type === 'put' ? 'Strong Sell' : 'Strong Buy'}`;

      await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, { chat_id: CHAT_ID, text: message });

      // فحص النتيجة بعد دقيقتين وإرسال النتيجة المطلوبة فقط
      setTimeout(async () => {
        const currentPrices = await getMarketData(pair);
        if (currentPrices) {
          const exitPrice = currentPrices[currentPrices.length - 1];
          const isWin = (type === "call" && exitPrice > entryPrice) || (type === "put" && exitPrice < entryPrice);

          const resultMsg = `📊 نتيجة ${pair.slice(0,3)}/${pair.slice(3)} (${entryTime})\n${isWin ? "Win ✅" : "Loss ❌"}`;

          await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
            chat_id: CHAT_ID,
            text: resultMsg
          });
        }
      }, 120000);
    }
  }
}

// فحص كل دقيقة عن فرصة
setInterval(analyzeAndSend, 60000);
console.log("🚀 البوت جاهز: استراتيجية احترافية بدون مضاعفات...");
