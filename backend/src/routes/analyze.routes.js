import express from "express";
import upload from "../services/multer.service.js";
import { analyzeResume } from "../controllers/analyze.controller.js";

const router = express.Router();

router.post(
  "/",
  upload.single("resume"),
  analyzeResume
);

router.use((error, req, res, next) => {
  if (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Invalid resume upload"
    });
  }

  next();
});

export default router;
