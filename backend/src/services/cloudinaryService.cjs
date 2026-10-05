const cloudinary = require('../config/cloudinary.cjs')
const streamifier = require('streamifier')

// Sequelize,(N/A)
function cloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  )
}

const uploadImage = (buffer) => {
  if (!cloudinaryConfigured()) {
    console.error('Cloudinary keys are missing - set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET')
    const error = new Error('Image uploads are not set up yet. Paste an image link instead, or ask the developer to add the Cloudinary keys.')
    error.status = 503
    error.expose = true
    return Promise.reject(error)
  }
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'kzn-fasteners/products',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload failed:', error.message)
          const failure = new Error('The image could not be uploaded. Please try again or use an image link.')
          failure.status = 502
          failure.expose = true
          reject(failure)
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
  cloudinaryConfigured,
}

// Title: Model Querying - Basics
// Author: Sequelize
// Date: (N/A)
// Version: 1
// Availability: https://console.cloudinary.com/app/c-478bdc9c44d583aaaf2c2cb19b9c33/home/dashboard 

// References (Sprint 4 updates)
//
// Title: Node.js image and video upload | Documentation
// Author: Cloudinary
// Date: (N/A)
// Version: cloudinary 2.11.0
// Availability: https://cloudinary.com/documentation/node_image_and_video_upload
//
// Title: cloudinary_npm (Cloudinary Node.js SDK)
// Author: Cloudinary
// Date: (N/A)
// Version: 2.11.0
// Availability: https://github.com/cloudinary/cloudinary_npm
