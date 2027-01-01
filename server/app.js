import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import ErrorHandler, { errorMiddleware } from "./middlewares/errorMiddleware.js";

import authRoutes from "./routes/authRoutes.js";
import bookRoutes from "./routes/bookRouter.js";
import borrowRouter from "./routes/borrowRouter.js";
import userRouter from "./routes/userRouter.js";
import aiRoutes from "./routes/aiRoutes.js";
import notificationRouter from "./routes/notificationRouter.js";
import categoryRouter from "./routes/categoryRouter.js";
import libraryRouter from "./routes/libraryRouter.js";
import suggestionRouter from "./routes/suggestionRouter.js";
import activityRouter from "./routes/activityRouter.js";
import { activityLogger } from "./services/activityLog.js";
import { securityHeaders } from "./middlewares/securityHeaders.js";
import { apiLimit } from "./middlewares/rateLimit.js";
import { pageResponder } from "./utils/webPage.js";
import { safePath } from "./utils/safePath.js";

export const app = express();

// Behind Hostinger's (or any) HTTPS proxy: trust X-Forwarded-* for protocol and client IP
app.set("trust proxy", 1);
// Do not tell visitors what the server is built with
app.disable("x-powered-by");
app.use(securityHeaders);

// First, so that refused and unreadable requests are logged too
app.use(activityLogger);

// CORS: only this site's own addresses. The Vite dev server is added in development
const allowedOrigins = process.env.NODE_ENV === "development" ? ["http://localhost:5173"] : [];

// FRONTEND_URL may list several origins, comma-separated (e.g. https://pcmcs.in,https://www.pcmcs.in)
for (const url of (process.env.FRONTEND_URL || "").split(",")) {
  if (url.trim()) allowedOrigins.push(url.trim().replace(/\/$/, ""));
}

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests without an Origin header
      if (!origin) return callback(null, true);

      // Allow explicitly configured origins
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Development only: phones on the same Wi-Fi open the Vite dev server by
      // its LAN address (e.g. http://192.168.1.5:5173) to test QR check-in
      const isLanDevOrigin =
        process.env.NODE_ENV === "development" &&
        /^http:\/\/(192\.168|10)\.\d{1,3}\.\d{1,3}(\.\d{1,3})?:5173$/.test(origin);

      if (isLanDevOrigin) {
        return callback(null, true);
      }

      console.error(`CORS blocked: ${origin}`);
      return callback(new ErrorHandler("The library server does not accept requests from this web address.", 403));
    },

    credentials: true,

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Request-Timestamp",
    ],

    preflightContinue: false,
    optionsSuccessStatus: 204,
  })
);



app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// A request of any other kind has no body: controllers still get an empty one, not a crash
app.use((req, res, next) => {
  req.body ??= {};
  next();
});



// Request Logger
app.use((req, res, next) => {
  // Never the query or a token: a QR code or password link must not be in the log
  console.log(`${req.method} request to ${safePath(req.url)}`);
  next();
});

// A generous ceiling per address: a whole college may share one
app.use("/api", apiLimit);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/borrow", borrowRouter);
app.use("/api/users", userRouter);
app.use("/api/ai", aiRoutes);
app.use("/api/notifications", notificationRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/library", libraryRouter);
app.use("/api/suggestions", suggestionRouter);
app.use("/api/activity", activityRouter);

// Production: serve the built React app (client/dist) from this same server, so the
// site and /api share one origin. Any non-API GET falls back to index.html for the router.
const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../client/dist");
if (fs.existsSync(path.join(clientDist, "index.html"))) {
  const sendPage = pageResponder(fs.readFileSync(path.join(clientDist, "index.html"), "utf8"));
  // Built files carry a hash of their contents in the name, so they never change
  app.use("/assets", express.static(path.join(clientDist, "assets"), { immutable: true, maxAge: "1y" }));
  app.get(["/", "/index.html"], sendPage);
  app.use(express.static(clientDist, { index: false, maxAge: "1h" }));
  app.use((req, res, next) => {
    // A missing script or style (an old page after a new release) must be a 404, not a page
    if (req.method !== "GET" || req.path.startsWith("/api") || req.path.startsWith("/assets/")) return next();
    sendPage(req, res);
  });
}

// Add BEFORE errorMiddleware
app.use((req, res) => {
  console.log("❌ Unmatched route:", req.method, safePath(req.url));
  res.locals.notFound = true;
  res.status(404).json({ success: false, message: `Route ${req.method} ${safePath(req.url)} not found` });
});

// Error middleware (ALWAYS LAST)
app.use(errorMiddleware);