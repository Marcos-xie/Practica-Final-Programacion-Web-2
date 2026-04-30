import { User } from '../models/User.js';
import { Company } from '../models/Company.js';
import { AppError } from '../utils/AppError.js';

export const updatePersonalData = async (req, res, next) => {
  try {
    const { name, lastName, nif } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return next(AppError.notFound('User not found'));
    }

    user.name = name;
    user.lastName = lastName;
    user.nif = nif;

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      status: 'success',
      data: { user }
    });
  } catch (err) {
    next(err);
  }
};

export const createCompany = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (user.status !== 'verified') {
      return next(AppError.forbidden('User must be verified to create a company'));
    }

    if (user.role !== 'admin') {
      return next(AppError.forbidden('Only admin users can create a company'));
    }

    if (user.company) {
      return next(AppError.badRequest('User already has a company'));
    }

    const { name, cif, isFreelance, address } = req.body;

    const companyData = {
      owner: user._id,
      isFreelance,
      address
    };

    if (!isFreelance) {
      companyData.name = name;
      companyData.cif = cif;
    } else {
      companyData.name = `${user.name} ${user.lastName}`;
      companyData.cif = user.nif;
    }

    const newCompany = await Company.create(companyData);

    user.company = newCompany._id;
    await user.save({ validateBeforeSave: false });

    res.status(201).json({
      status: 'success',
      data: {
        company: newCompany,
        user
      }
    });
  } catch (err) {
    next(err);
  }
};

export const updateLogo = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user.company) {
      return next(AppError.badRequest("User doesn't have a company"));
    }

    if (!req.file) {
      return next(AppError.badRequest('Please upload a file'));
    }

    const company = await Company.findById(user.company);
    company.logo = `/uploads/${req.file.filename}`;
    await company.save();

    res.status(200).json({
      status: 'success',
      data: { company }
    });
  } catch (err) {
    next(err);
  }
};

export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('company');

    res.status(200).json({
      status: 'success',
      data: { user }
    });
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const soft = req.query.soft === 'true';

    if (soft) {
      await User.findByIdAndUpdate(req.user.id, { deleted: true });
      return res.status(200).json({
        status: 'success',
        message: 'User archived successfully'
      });
    }

    await User.findByIdAndDelete(req.user.id);
    res.status(200).json({
      status: 'success',
      message: 'User deleted permanently'
    });
  } catch (err) {
    next(err);
  }
};

export const inviteUser = async (req, res, next) => {
  try {
    const inviter = await User.findById(req.user.id);
    if (!inviter.company) {
      return next(AppError.badRequest("You don't belong to any company"));
    }

    if (inviter.role !== 'admin') {
      return next(AppError.forbidden('Only admins can invite new users to the company'));
    }

    const { email } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(AppError.badRequest('User already exists in the system'));
    }

    const randomPassword = Math.random().toString(36).slice(-10) + 'A1!';

    const newUser = await User.create({
      email,
      password: randomPassword,
      role: 'guest',
      status: 'pending',
      company: inviter.company,
      verificationCode: 'INVITED'
    });

    res.status(200).json({
      status: 'success',
      message: `Invitation sent to ${email}`,
      data: {
        provisionalPassword: randomPassword
      }
    });
  } catch (err) {
    next(err);
  }
};
