import { Client } from '../models/Client.js';
import { AppError } from '../utils/AppError.js';

export const createClient = async (req, res, next) => {
  try {
    const { name, cif, email, phone, address } = req.body;

    const existing = await Client.findOne({ company: req.user.company, cif });
    if (existing) {
      return next(AppError.conflict('A client with this CIF already exists in your company'));
    }

    const client = await Client.create({
      user: req.user._id,
      company: req.user.company,
      name,
      cif,
      email,
      phone,
      address
    });

    const io = req.app.get('io');
    if (io) {
      io.to(req.user.company.toString()).emit('client:new', client);
    }

    res.status(201).json({
      status: 'success',
      data: { client }
    });
  } catch (err) {
    next(err);
  }
};

export const getClients = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { company: req.user.company };

    if (req.query.name) {
      filter.name = { $regex: req.query.name, $options: 'i' };
    }

    let sortObj = { createdAt: -1 };
    if (req.query.sort) {
      const sortField = req.query.sort.startsWith('-') ? req.query.sort.slice(1) : req.query.sort;
      const sortOrder = req.query.sort.startsWith('-') ? -1 : 1;
      sortObj = { [sortField]: sortOrder };
    }

    const [clients, totalItems] = await Promise.all([
      Client.find(filter).sort(sortObj).skip(skip).limit(limit),
      Client.countDocuments(filter)
    ]);

    res.status(200).json({
      status: 'success',
      data: clients,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page
    });
  } catch (err) {
    next(err);
  }
};

export const getClient = async (req, res, next) => {
  try {
    const client = await Client.findOne({
      _id: req.params.id,
      company: req.user.company
    });

    if (!client) {
      return next(AppError.notFound('Client not found'));
    }

    res.status(200).json({
      status: 'success',
      data: { client }
    });
  } catch (err) {
    next(err);
  }
};

export const updateClient = async (req, res, next) => {
  try {
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, company: req.user.company },
      req.body,
      { returnDocument: 'after', runValidators: true }
    );

    if (!client) {
      return next(AppError.notFound('Client not found'));
    }

    res.status(200).json({
      status: 'success',
      data: { client }
    });
  } catch (err) {
    next(err);
  }
};

export const deleteClient = async (req, res, next) => {
  try {
    const soft = req.query.soft === 'true';

    if (soft) {
      const client = await Client.findOneAndUpdate(
        { _id: req.params.id, company: req.user.company },
        { deleted: true },
        { returnDocument: 'after' }
      );
      if (!client) {
        return next(AppError.notFound('Client not found'));
      }
      return res.status(200).json({
        status: 'success',
        message: 'Client archived successfully'
      });
    }

    const client = await Client.findOneAndDelete({
      _id: req.params.id,
      company: req.user.company
    });

    if (!client) {
      return next(AppError.notFound('Client not found'));
    }

    res.status(200).json({
      status: 'success',
      message: 'Client deleted permanently'
    });
  } catch (err) {
    next(err);
  }
};

export const getArchivedClients = async (req, res, next) => {
  try {
    const clients = await Client.find({
      company: req.user.company,
      deleted: true
    }).setOptions({ includeDeleted: true });

    res.status(200).json({
      status: 'success',
      data: clients
    });
  } catch (err) {
    next(err);
  }
};

export const restoreClient = async (req, res, next) => {
  try {
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, company: req.user.company, deleted: true },
      { deleted: false },
      { returnDocument: 'after', includeDeleted: true }
    ).setOptions({ includeDeleted: true });

    if (!client) {
      return next(AppError.notFound('Archived client not found'));
    }

    res.status(200).json({
      status: 'success',
      data: { client }
    });
  } catch (err) {
    next(err);
  }
};
