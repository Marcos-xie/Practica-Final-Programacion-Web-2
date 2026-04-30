export class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(msg) {
    return new AppError(msg, 400);
  }

  static unauthorized(msg = 'Unauthorized') {
    return new AppError(msg, 401);
  }

  static forbidden(msg = 'Forbidden') {
    return new AppError(msg, 403);
  }

  static notFound(msg = 'Resource not found') {
    return new AppError(msg, 404);
  }

  static conflict(msg) {
    return new AppError(msg, 409);
  }

  static internal(msg = 'Internal server error') {
    return new AppError(msg, 500);
  }
}
