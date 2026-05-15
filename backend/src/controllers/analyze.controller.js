import fs from "fs";
import pdfParse from "pdf-parse-fixed";
import { calculateMatchPercentage, extractKeywords } from "../utils/matchCalculator.js";

export const analyzeResume = async (req, res) => {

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

    const filePath = req.file.path;

    const dataBuffer = fs.readFileSync(filePath);

    const pdfData = await pdfParse(dataBuffer);
    const resumeText = pdfData.text;

    // Calculate matching percentage
    const matchPercentage = calculateMatchPercentage(jobDescription, resumeText);
    
    // Extract keywords from both
    const jobKeywords = extractKeywords(jobDescription);
    const resumeKeywords = extractKeywords(resumeText);

    return res.json({
      success: true,
      extractedText: resumeText,
      matchPercentage,
      jobKeywords,
      resumeKeywords
    });

  } catch (error) {

    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Error parsing PDF"
    });

  }

};