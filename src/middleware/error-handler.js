import { logToSlack } from '../services/logger.service.js';

export const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (err.name === 'ZodError' || err.constructor?.name === 'ZodError') {
    const issues = err.issues || err.errors || [];
    const errors = issues.map((e) => ({
      field: (e.path || []).join('.'),
      message: e.message
    }));
    return res.status(400).json({
      status: 'fail',
      message: 'Validation error',
      errors
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {}).join(', ');
    return res.status(409).json({
      status: 'fail',
      message: `Duplicate field value: ${field}. Please use another value!`
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ status: 'fail', message: 'Invalid token. Please log in again.' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ status: 'fail', message: 'Your token has expired. Please log in again.' });
  }

  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message
    });
  }

  if (err.statusCode >= 500) {
    logToSlack(err, req);
  }

  console.error('ERROR', err);
  return res.status(500).json({
    status: 'error',
    message: 'Something went very wrong!'
  });
};
