// src/app.js

import express from "express";
import cors from "cors";
import analyzeRoutes from "./routes/analyze.routes.js";
const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use("/api/analyze", analyzeRoutes);

// Test Route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "ATS Checker Backend Running"
  });
});

export default app;