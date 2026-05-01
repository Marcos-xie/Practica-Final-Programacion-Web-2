import { Project } from '../models/Project.js';
import { Client } from '../models/Client.js';
import { AppError } from '../utils/AppError.js';

export const createProject = async (req, res, next) => {
  try {
    const { name, projectCode, client, address, email, notes } = req.body;

    const clientExists = await Client.findOne({
      _id: client,
      company: req.user.company
    });

    if (!clientExists) {
      return next(AppError.notFound('Client not found in your company'));
    }

    const existingProject = await Project.findOne({
      company: req.user.company,
      projectCode
    });

    if (existingProject) {
      return next(AppError.conflict('A project with this code already exists in your company'));
    }

    const project = await Project.create({
      user: req.user._id,
      company: req.user.company,
      client,
      name,
      projectCode,
      address,
      email,
      notes
    });

    const io = req.app.get('io');
    if (io) {
      io.to(req.user.company.toString()).emit('project:new', project);
    }

    res.status(201).json({
      status: 'success',
      data: { project }
    });
  } catch (err) {
    next(err);
  }
};

export const getProjects = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { company: req.user.company };

    if (req.query.client) {
      filter.client = req.query.client;
    }
    if (req.query.name) {
      filter.name = { $regex: req.query.name, $options: 'i' };
    }
    if (req.query.active !== undefined) {
      filter.active = req.query.active === 'true';
    }

    let sortObj = { createdAt: -1 };
    if (req.query.sort) {
      const sortField = req.query.sort.startsWith('-') ? req.query.sort.slice(1) : req.query.sort;
      const sortOrder = req.query.sort.startsWith('-') ? -1 : 1;
      sortObj = { [sortField]: sortOrder };
    }

    const [projects, totalItems] = await Promise.all([
      Project.find(filter).populate('client', 'name cif').sort(sortObj).skip(skip).limit(limit),
      Project.countDocuments(filter)
    ]);

    res.status(200).json({
      status: 'success',
      data: projects,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page
    });
  } catch (err) {
    next(err);
  }
};

export const getProject = async (req, res, next) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      company: req.user.company
    }).populate('client', 'name cif email');

    if (!project) {
      return next(AppError.notFound('Project not found'));
    }

    res.status(200).json({
      status: 'success',
      data: { project }
    });
  } catch (err) {
    next(err);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, company: req.user.company },
      req.body,
      { returnDocument: 'after', runValidators: true }
    );

    if (!project) {
      return next(AppError.notFound('Project not found'));
    }

    res.status(200).json({
      status: 'success',
      data: { project }
    });
  } catch (err) {
    next(err);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const soft = req.query.soft === 'true';

    if (soft) {
      const project = await Project.findOneAndUpdate(
        { _id: req.params.id, company: req.user.company },
        { deleted: true },
        { returnDocument: 'after' }
      );
      if (!project) {
        return next(AppError.notFound('Project not found'));
      }
      return res.status(200).json({
        status: 'success',
        message: 'Project archived successfully'
      });
    }

    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      company: req.user.company
    });

    if (!project) {
      return next(AppError.notFound('Project not found'));
    }

    res.status(200).json({
      status: 'success',
      message: 'Project deleted permanently'
    });
  } catch (err) {
    next(err);
  }
};

export const getArchivedProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({
      company: req.user.company,
      deleted: true
    }).setOptions({ includeDeleted: true });

    res.status(200).json({
      status: 'success',
      data: projects
    });
  } catch (err) {
    next(err);
  }
};

export const restoreProject = async (req, res, next) => {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, company: req.user.company, deleted: true },
      { deleted: false },
      { returnDocument: 'after', includeDeleted: true }
    ).setOptions({ includeDeleted: true });

    if (!project) {
      return next(AppError.notFound('Archived project not found'));
    }

    res.status(200).json({
      status: 'success',
      data: { project }
    });
  } catch (err) {
    next(err);
  }
};
