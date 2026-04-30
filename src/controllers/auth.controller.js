import jwt from 'jsonwebtoken';
import { promisify } from 'util';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/index.js';
import { sendVerificationEmail } from '../services/mail.service.js';

const signToken = (id) => {
  return jwt.sign({ id }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn
  });
};

const signRefreshToken = (id) => {
  return jwt.sign({ id }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn
  });
};

const createSendToken = (user, statusCode, res) => {
  const accessToken = signToken(user._id);
  const refreshToken = signRefreshToken(user._id);

  user.password = undefined;

  res.status(statusCode).json({
    status: 'success',
    token: accessToken,
    refreshToken,
    data: {
      user: {
        email: user.email,
        status: user.status,
        role: user.role
      }
    }
  });
};

export const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const code = Math.floor(100000 + Math.random() * 900000).toString();

    const newUser = await User.create({
      email,
      password,
      verificationCode: code
    });

    await sendVerificationEmail(email, code);

    createSendToken(newUser, 201, res);
  } catch (err) {
    next(err);
  }
};

export const validateEmail = async (req, res, next) => {
  try {
    const { code } = req.body;
    const user = req.user;

    if (user.status === 'verified') {
      return next(AppError.badRequest('User is already verified'));
    }

    if (user.verificationAttempts <= 0) {
      return next(new AppError('Too many requests, verification blocked', 429));
    }

    if (user.verificationCode === code) {
      user.status = 'verified';
      await user.save({ validateBeforeSave: false });

      return res.status(200).json({
        status: 'success',
        message: 'Email successfully verified'
      });
    } else {
      user.verificationAttempts -= 1;
      await user.save({ validateBeforeSave: false });
      return next(AppError.badRequest(`Invalid code. You have ${user.verificationAttempts} attempts left.`));
    }
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.correctPassword(password, user.password))) {
      return next(AppError.unauthorized('Incorrect email or password'));
    }

    createSendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return next(AppError.unauthorized('Refresh token is missing'));
    }

    const decoded = await promisify(jwt.verify)(refreshToken, config.jwt.refreshSecret);

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return next(AppError.unauthorized('The user belonging to this token does no longer exist.'));
    }

    createSendToken(currentUser, 200, res);
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(AppError.unauthorized('Invalid or expired refresh token'));
    }
    next(err);
  }
};

export const logout = async (req, res, next) => {
  try {
    res.status(200).json({
      status: 'success',
      message: 'Logged out successfully'
    });
  } catch (err) {
    next(err);
  }
};
