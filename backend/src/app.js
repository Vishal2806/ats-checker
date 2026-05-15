// src/app.js

import express from "express";
import cors from "cors";
import analyzeRoutes from "./routes/analyze.routes.js";
import reportRoutes from "./routes/report.routes.js";
const app = express();

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(",").map((origin) => origin.trim())
  : true;
const jsonLimit = process.env.JSON_LIMIT || "1mb";

// Middlewares
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: jsonLimit }));
app.use("/api/analyze", analyzeRoutes);
app.use("/api/reports", reportRoutes);

// Test Route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "ATS Checker Backend Running",
    database: process.env.MONGODB_URI ? "configured" : "not configured"
  });
});

export default app;
