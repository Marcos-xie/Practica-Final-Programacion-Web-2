import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema(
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
    name: {
      type: String,
      required: [true, 'Client name is required']
    },
    cif: {
      type: String,
      required: [true, 'CIF is required']
    },
    email: {
      type: String,
      lowercase: true
    },
    phone: String,
    address: {
      street: String,
      number: String,
      postal: String,
      city: String,
      province: String
    },
    deleted: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

clientSchema.index({ company: 1, cif: 1 }, { unique: true });
clientSchema.index({ company: 1 });
clientSchema.index({ name: 1 });

clientSchema.pre(/^find/, function () {
  if (this.getOptions().includeDeleted) return;
  this.find({ deleted: { $ne: true } });
});

export const Client = mongoose.model('Client', clientSchema);
