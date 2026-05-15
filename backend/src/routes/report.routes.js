import express from "express";
import { deleteReport, getReportById, getReports } from "../controllers/report.controller.js";

const router = express.Router();

router.get("/", getReports);
router.get("/:id", getReportById);
router.delete("/:id", deleteReport);

export default router;
