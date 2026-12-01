const multer = require('multer');

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      const error = new Error('Cover image must be JPG, PNG, or WebP');
      error.statusCode = 400;
      callback(error);
      return;
    }
    callback(null, true);
  },
});

module.exports = imageUpload;
