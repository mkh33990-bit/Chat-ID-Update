import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import axios from "axios";

const CHAT_ID = process.env.CHAT_ID || "-1007120115025";
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;

const app = express();
const httpServer = createServer(app);

// Simple signal monitoring simulation
async function sendSignal(pair: string, price: string, type: "BUY" | "SELL") {
  if (!TELEGRAM_TOKEN) return;
  const message = `🚀 Signal for ${pair}\nType: ${type}\nPrice: ${price}\nTime: ${new Date().toLocaleTimeString()}`;
  try {
    await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      chat_id: CHAT_ID,
      text: message,
    });
    console.log(`Signal sent for ${pair}`);
  } catch (err) {
    console.error(`Error sending signal for ${pair}:`, err);
  }
}

// Monitor BTC/USD and ETH/USD
setInterval(async () => {
  // Mock price fetching or logic
  const pairs = ["BTC/USD", "ETH/USD"];
  for (const pair of pairs) {
    const mockPrice = (Math.random() * 50000).toFixed(2);
    const mockType = Math.random() > 0.5 ? "BUY" : "SELL";
    await sendSignal(pair, mockPrice, mockType);
  }
}, 60000); // Check every minute


declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  await registerRoutes(httpServer, app);

  app.get('/', (req, res) => {
    res.send('Bot is Running');
  });

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);

  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();
