function notFound(req, res, next) {
  next(Object.assign(new Error(`Route not found: ${req.originalUrl}`), { status: 404 }));
}

function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  res.status(status).json({ message: err.message || 'Server error', details: err.details || null });
}

module.exports = { notFound, errorHandler };
