const multer = require("multer");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");

// ---------------- Ensure Upload Folder Exists ----------------
const UPLOAD_PATH = process.env.UPLOAD_PATH || path.join(__dirname, "../public/images/upload");
if (!fs.existsSync(UPLOAD_PATH)) {
  fs.mkdirSync(UPLOAD_PATH, { recursive: true });
}

// ---------------- Multer Storage ----------------
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_PATH);
  },
  filename: function (req, file, cb) {
    crypto.randomBytes(16, function (err, bytes) {
      if (err) return cb(err);

      const uniqueName =
        bytes.toString("hex") + Date.now() + path.extname(file.originalname);
      cb(null, uniqueName);
    });
  },
});

// ---------------- File Filters (security) ----------------
function fileFilter(req, file, cb) {
  const allowedTypes = /jpeg|jpg|png|gif/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error("Only image files are allowed (jpeg, jpg, png, gif)!"));
  }
}

// ---------------- Multer Instance ----------------
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // max 5MB
});

module.exports = upload;
   