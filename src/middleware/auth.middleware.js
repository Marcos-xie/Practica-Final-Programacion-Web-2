import jwt from 'jsonwebtoken';
import { promisify } from 'util';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/index.js';

export const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(AppError.unauthorized('You are not logged in! Please log in to get access.'));
    }

    const decoded = await promisify(jwt.verify)(token, config.jwt.secret);

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return next(AppError.unauthorized('The user belonging to this token does no longer exist.'));
    }

    req.user = currentUser;
    next();
  } catch (err) {
    next(err);
  }
};

export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(AppError.forbidden('You do not have permission to perform this action'));
    }
    next();
  };
};
