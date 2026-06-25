const path = require('path');
const multer = require('multer');

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const base = path.join(__dirname, '..', '..', '..', 'uploads');
    const folder = file.fieldname === 'profile_photo' ? 'profile_photos' : file.fieldname === 'certificate' ? 'certificates' : 'session_files';
    cb(null, path.join(base, folder));
  },
  filename(req, file, cb) {
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`);
  }
});

module.exports = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (!allowedTypes.has(file.mimetype)) return cb(new Error('Only JPG, PNG, WebP, and PDF uploads are allowed'));
    cb(null, true);
  }
});
