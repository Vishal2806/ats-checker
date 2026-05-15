import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    fileName: {
      type: String,
      trim: true,
      default: "resume.pdf"
    },
    jobDescription: {
      type: String,
      trim: true,
      required: true
    },
    extractedText: {
      type: String,
      default: ""
    },
    matchPercentage: {
      type: Number,
      default: 0
    },
    readinessScore: {
      type: Number,
      default: 0
    },
    jobKeywords: [String],
    resumeKeywords: [String],
    matchedKeywords: [String],
    missingKeywords: [String],
    strengths: [String],
    weaknesses: [String],
    actionPlan: [
      {
        priority: String,
        title: String,
        detail: String
      }
    ],
    rewriteSuggestions: [
      {
        title: String,
        before: String,
        after: String
      }
    ],
    sectionScores: [
      {
        name: String,
        present: Boolean
      }
    ],
    impactSignals: {
      hasMetrics: Boolean,
      actionVerbs: [String],
      bulletCount: Number
    },
    aiSummary: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

reportSchema.index({ createdAt: -1 });
reportSchema.index({ readinessScore: -1 });

const Report = mongoose.models.Report || mongoose.model("Report", reportSchema);

export default Report;
