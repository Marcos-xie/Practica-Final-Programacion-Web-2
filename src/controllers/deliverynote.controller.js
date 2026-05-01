import { DeliveryNote } from '../models/DeliveryNote.js';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { generateDeliveryNotePdf } from '../services/pdf.service.js';
import { uploadImage, uploadPdf } from '../services/storage.service.js';

export const createDeliveryNote = async (req, res, next) => {
  try {
    const { project, client, format, description, workDate, material, quantity, unit, hours, workers } = req.body;

    const projectExists = await Project.findOne({
      _id: project,
      company: req.user.company
    });

    if (!projectExists) {
      return next(AppError.notFound('Project not found in your company'));
    }

    const noteData = {
      user: req.user._id,
      company: req.user.company,
      client,
      project,
      format,
      description,
      workDate: new Date(workDate)
    };

    if (format === 'material') {
      noteData.material = material;
      noteData.quantity = quantity;
      noteData.unit = unit;
    } else {
      noteData.hours = hours;
      if (workers && workers.length > 0) {
        noteData.workers = workers;
      }
    }

    const deliveryNote = await DeliveryNote.create(noteData);

    const io = req.app.get('io');
    if (io) {
      io.to(req.user.company.toString()).emit('deliverynote:new', deliveryNote);
    }

    res.status(201).json({
      status: 'success',
      data: { deliveryNote }
    });
  } catch (err) {
    next(err);
  }
};

export const getDeliveryNotes = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { company: req.user.company };

    if (req.query.project) filter.project = req.query.project;
    if (req.query.client) filter.client = req.query.client;
    if (req.query.format) filter.format = req.query.format;
    if (req.query.signed !== undefined) filter.signed = req.query.signed === 'true';

    if (req.query.from || req.query.to) {
      filter.workDate = {};
      if (req.query.from) filter.workDate.$gte = new Date(req.query.from);
      if (req.query.to) filter.workDate.$lte = new Date(req.query.to);
    }

    let sortObj = { workDate: -1 };
    if (req.query.sort) {
      const sortField = req.query.sort.startsWith('-') ? req.query.sort.slice(1) : req.query.sort;
      const sortOrder = req.query.sort.startsWith('-') ? -1 : 1;
      sortObj = { [sortField]: sortOrder };
    }

    const [deliveryNotes, totalItems] = await Promise.all([
      DeliveryNote.find(filter)
        .populate('client', 'name cif')
        .populate('project', 'name projectCode')
        .sort(sortObj)
        .skip(skip)
        .limit(limit),
      DeliveryNote.countDocuments(filter)
    ]);

    res.status(200).json({
      status: 'success',
      data: deliveryNotes,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page
    });
  } catch (err) {
    next(err);
  }
};

export const getDeliveryNote = async (req, res, next) => {
  try {
    const deliveryNote = await DeliveryNote.findOne({
      _id: req.params.id,
      company: req.user.company
    })
      .populate('user', 'name lastName email')
      .populate('client', 'name cif email phone address')
      .populate('project', 'name projectCode address');

    if (!deliveryNote) {
      return next(AppError.notFound('Delivery note not found'));
    }

    res.status(200).json({
      status: 'success',
      data: { deliveryNote }
    });
  } catch (err) {
    next(err);
  }
};

export const downloadPdf = async (req, res, next) => {
  try {
    const deliveryNote = await DeliveryNote.findOne({
      _id: req.params.id,
      company: req.user.company
    })
      .populate('user', 'name lastName email')
      .populate('company', 'name cif address logo')
      .populate('client', 'name cif email phone address')
      .populate('project', 'name projectCode address');

    if (!deliveryNote) {
      return next(AppError.notFound('Delivery note not found'));
    }

    if (deliveryNote.signed && deliveryNote.pdfUrl) {
      return res.redirect(deliveryNote.pdfUrl);
    }

    const pdfBuffer = await generateDeliveryNotePdf(deliveryNote);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=albaran-${deliveryNote._id}.pdf`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

export const signDeliveryNote = async (req, res, next) => {
  try {
    const deliveryNote = await DeliveryNote.findOne({
      _id: req.params.id,
      company: req.user.company
    });

    if (!deliveryNote) {
      return next(AppError.notFound('Delivery note not found'));
    }

    if (deliveryNote.signed) {
      return next(AppError.badRequest('This delivery note is already signed'));
    }

    if (!req.file) {
      return next(AppError.badRequest('Signature image is required'));
    }

    const signatureUrl = await uploadImage(req.file.buffer);

    deliveryNote.signed = true;
    deliveryNote.signedAt = new Date();
    deliveryNote.signatureUrl = signatureUrl;
    await deliveryNote.save();

    const populated = await DeliveryNote.findById(deliveryNote._id)
      .populate('user', 'name lastName email')
      .populate('company', 'name cif address logo')
      .populate('client', 'name cif email phone address')
      .populate('project', 'name projectCode address');

    const pdfBuffer = await generateDeliveryNotePdf(populated);
    const pdfUrl = await uploadPdf(pdfBuffer);

    deliveryNote.pdfUrl = pdfUrl;
    await deliveryNote.save();

    const io = req.app.get('io');
    if (io) {
      io.to(req.user.company.toString()).emit('deliverynote:signed', deliveryNote);
    }

    res.status(200).json({
      status: 'success',
      data: { deliveryNote }
    });
  } catch (err) {
    next(err);
  }
};

export const deleteDeliveryNote = async (req, res, next) => {
  try {
    const deliveryNote = await DeliveryNote.findOne({
      _id: req.params.id,
      company: req.user.company
    });

    if (!deliveryNote) {
      return next(AppError.notFound('Delivery note not found'));
    }

    if (deliveryNote.signed) {
      return next(AppError.badRequest('Cannot delete a signed delivery note'));
    }

    await DeliveryNote.findByIdAndDelete(deliveryNote._id);

    res.status(200).json({
      status: 'success',
      message: 'Delivery note deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};
