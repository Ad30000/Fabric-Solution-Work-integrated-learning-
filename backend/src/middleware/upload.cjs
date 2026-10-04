const multer = require('multer')

const storage = multer.memoryStorage()
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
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
