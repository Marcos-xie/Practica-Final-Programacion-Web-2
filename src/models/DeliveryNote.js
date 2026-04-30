import mongoose from 'mongoose';

const deliveryNoteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      required: true
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    format: {
      type: String,
      enum: ['material', 'hours'],
      required: true
    },
    description: {
      type: String,
      required: [true, 'Description is required']
    },
    workDate: {
      type: Date,
      required: [true, 'Work date is required']
    },
    material: String,
    quantity: Number,
    unit: String,
    hours: Number,
    workers: [
      {
        name: String,
        hours: Number
      }
    ],
    signed: {
      type: Boolean,
      default: false
    },
    signedAt: Date,
    signatureUrl: String,
    pdfUrl: String,
    deleted: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

deliveryNoteSchema.index({ company: 1 });
deliveryNoteSchema.index({ project: 1 });
deliveryNoteSchema.index({ client: 1 });
deliveryNoteSchema.index({ user: 1 });
deliveryNoteSchema.index({ workDate: 1 });

deliveryNoteSchema.pre(/^find/, function () {
  if (this.getOptions().includeDeleted) return;
  this.find({ deleted: { $ne: true } });
});

export const DeliveryNote = mongoose.model('DeliveryNote', deliveryNoteSchema);
