const cloudinary = require('../config/cloudinary.cjs')
const streamifier = require('streamifier')

// Sequelize,(N/A)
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

// Title: Model Querying - Basics
// Author: Sequelize
// Date: (N/A)
// Version: 1
// Availability: https://console.cloudinary.com/app/c-478bdc9c44d583aaaf2c2cb19b9c33/home/dashboard 