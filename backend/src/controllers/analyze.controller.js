import fs from "fs";
import pdfParse from "pdf-parse-fixed";
import { isDatabaseConnected } from "../config/db.js";
import Report from "../models/report.model.js";
import { formatReport } from "./report.controller.js";
import { analyzeResumeMatch } from "../utils/matchCalculator.js";

export const analyzeResume = async (req, res) => {
  let filePath;

  try {

    // Check if file exists
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No resume file uploaded"
      });
    }

    // Get job description from request body
    const { jobDescription } = req.body;
    if (!jobDescription) {
      return res.status(400).json({
        success: false,
        message: "Job description is required"
      });
    }

    filePath = req.file.path;

    const dataBuffer = fs.readFileSync(filePath);

    const pdfData = await pdfParse(dataBuffer);
    const resumeText = pdfData.text;

    const analysis = analyzeResumeMatch(jobDescription, resumeText);
    const reportPayload = {
      fileName: req.file.originalname,
      jobDescription,
      extractedText: resumeText,
      ...analysis
    };

    let savedReport = null;

    if (isDatabaseConnected()) {
      savedReport = await Report.create(reportPayload);
    }

    return res.json({
      success: true,
      databaseConnected: isDatabaseConnected(),
      ...(savedReport ? formatReport(savedReport.toObject()) : reportPayload)
    });

  } catch (error) {

    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Error parsing PDF"
    });

  } finally {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

};
