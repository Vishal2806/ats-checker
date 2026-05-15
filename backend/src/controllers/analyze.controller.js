import fs from "fs";
import pdfParse from "pdf-parse-fixed";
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

    return res.json({
      success: true,
      extractedText: resumeText,
      ...analysis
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
