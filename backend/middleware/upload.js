const fs = require('fs');
const path = require('path');
const multer = require('multer');
const config = require('../config');

const VIDEOS_UPLOAD_DIR = path.join(config.UPLOADS_DIR, 'videos');
const THUMBS_UPLOAD_DIR = path.join(config.UPLOADS_DIR, 'thumbnails');

const ALLOWED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'];
const ALLOWED_VIDEO_EXTENSIONS = ['.mp4', '.webm', '.ogg', '.ogv', '.mov', '.avi', '.mkv'];

function ensureUploadDirs() {
  if (!fs.existsSync(VIDEOS_UPLOAD_DIR)) {
    fs.mkdirSync(VIDEOS_UPLOAD_DIR, { recursive: true });
  }
  if (!fs.existsSync(THUMBS_UPLOAD_DIR)) {
    fs.mkdirSync(THUMBS_UPLOAD_DIR, { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    ensureUploadDirs();
    if (file.fieldname === 'thumbnailFile') {
      return cb(null, THUMBS_UPLOAD_DIR);
    }
    return cb(null, VIDEOS_UPLOAD_DIR);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const rawBase = path.basename(file.originalname || 'file', ext);
    const safeBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 60) || 'file';
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  }
});

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (file.fieldname === 'thumbnailFile') {
    const isImageMime = (file.mimetype || '').startsWith('image/');
    if (!isImageMime && !ALLOWED_IMAGE_EXTENSIONS.includes(ext)) {
      return cb(new Error('Thumbnail must be an image file (.png, .jpg, .jpeg, .webp, .gif, .svg).'));
    }
    return cb(null, true);
  }

  if (file.fieldname === 'videoFile') {
    const isVideoMime = (file.mimetype || '').startsWith('video/');
    if (!isVideoMime && !ALLOWED_VIDEO_EXTENSIONS.includes(ext)) {
      return cb(new Error('Uploaded video file type is not recognized.'));
    }
    return cb(null, true);
  }

  return cb(new Error('Unexpected upload field.'));
}

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 250 * 1024 * 1024 // 250 MB max per file
  }
}).fields([
  { name: 'videoFile', maxCount: 1 },
  { name: 'thumbnailFile', maxCount: 1 }
]);

/**
 * Handles multipart file uploads for Admin video creation/update.
 * Skips seamlessly for regular JSON requests.
 */
function handleMediaUpload(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next();
  }
  multerUpload(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'File upload failed.' });
    }
    return next();
  });
}

module.exports = {
  handleMediaUpload,
  VIDEOS_UPLOAD_DIR,
  THUMBS_UPLOAD_DIR
};
