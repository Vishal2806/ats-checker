import fs from "fs";
import multer from "multer";
import path from "path";

const uploadDir = process.env.UPLOAD_DIR || "src/uploads";
const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB || 5);
const MAX_FILE_SIZE = maxFileSizeMb * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const safeName = path
      .basename(file.originalname, extension)
      .replace(/[^a-z0-9]/gi, "-")
      .replace(/-+/g, "-")
      .slice(0, 60);

    cb(null, `${Date.now()}-${safeName}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Only PDF resume files are allowed"));
    }

    cb(null, true);
  }
});

export default upload;
