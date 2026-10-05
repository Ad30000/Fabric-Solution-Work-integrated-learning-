const multer = require('multer')

const storage = multer.memoryStorage()
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 31, // main photo + up to 30 colour photos
  },
  fileFilter: (req, file, cb) => {
    if (allowedTypes.has(file.mimetype)) {
      return cb(null, true)
    }

    const error = new Error('Only JPEG, PNG and WebP images are allowed')
    error.status = 400
    return cb(error)
  },
})

module.exports = upload

// References (Sprint 4 updates)
//
// Title: Multer: Node.js middleware for handling multipart/form-data
// Author: Express.js (expressjs/multer contributors)
// Date: (N/A)
// Version: 2.4.0
// Availability: https://github.com/expressjs/multer
