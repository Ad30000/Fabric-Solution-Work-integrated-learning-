const cloudinary = require('../config/cloudinary.cjs')
const streamifier = require('streamifier')

const uploadImage = (buffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'kzn-fasteners/products',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          reject(error)
          return
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        })
      }
    )

    streamifier.createReadStream(buffer).pipe(uploadStream)
  })
}

module.exports = {
  uploadImage,
}