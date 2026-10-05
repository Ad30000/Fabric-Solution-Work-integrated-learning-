function notFound(req, res, next) {
  res.status(404)
  next(new Error(`Not found - ${req.originalUrl}`))
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // err.status lets middleware flag client errors; multer upload errors
  // (file too large, too many files) are also the client's fault.
  let statusCode = res.statusCode >= 400 ? res.statusCode : 500
  if (err.status >= 400 && err.status < 500) statusCode = err.status
  if (err.name === 'MulterError') statusCode = 400
  // err.expose marks a server-side error whose message is safe for customers
  // (e.g. "We could not start the payment"), as opposed to a crash.
  if (err.expose && err.status >= 500) statusCode = err.status
  const response = {
    message: statusCode >= 500 && !err.expose ? 'Internal server error' : err.message,
  }

  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    response.detail = err.message
  }

  res.status(statusCode).json(response)
}

module.exports = { notFound, errorHandler }

// References (Sprint 4 updates)
//
// Title: Error Handling · Express.js
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Express 5.2.1
// Availability: https://expressjs.com/en/5x/guide/error-handling/
