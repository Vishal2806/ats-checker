import { isDatabaseConnected } from "../config/db.js";
import Report from "../models/report.model.js";

export const getReports = async (req, res) => {
  if (!isDatabaseConnected()) {
    return res.json({
      success: true,
      databaseConnected: false,
      reports: []
    });
  }

  const limit = Math.min(Number(req.query.limit || 10), 50);
  const reports = await Report.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return res.json({
    success: true,
    databaseConnected: true,
    reports: reports.map(formatReport)
  });
};

export const getReportById = async (req, res) => {
  if (!isDatabaseConnected()) {
    return res.status(503).json({
      success: false,
      message: "Database is not connected"
    });
  }

  const report = await Report.findById(req.params.id).lean();

  if (!report) {
    return res.status(404).json({
      success: false,
      message: "Report not found"
    });
  }

  return res.json({
    success: true,
    report: formatReport(report)
  });
};

export const deleteReport = async (req, res) => {
  if (!isDatabaseConnected()) {
    return res.status(503).json({
      success: false,
      message: "Database is not connected"
    });
  }

  const deletedReport = await Report.findByIdAndDelete(req.params.id);

  if (!deletedReport) {
    return res.status(404).json({
      success: false,
      message: "Report not found"
    });
  }

  return res.json({
    success: true,
    message: "Report deleted"
  });
};

export const formatReport = (report) => ({
  ...report,
  id: report._id?.toString() || report.id,
  _id: undefined
});
