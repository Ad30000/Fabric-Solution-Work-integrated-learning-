function notFound(req, res, next) {
  res.status(404)
  next(new Error(`Not found - ${req.originalUrl}`))
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = res.statusCode >= 400 ? res.statusCode : 500
  const response = {
    message: statusCode >= 500 ? 'Internal server error' : err.message,
  }

  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    response.detail = err.message
  }

  res.status(statusCode).json(response)
}

module.exports = { notFound, errorHandler }
