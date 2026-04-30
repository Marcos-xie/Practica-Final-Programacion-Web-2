import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    name: {
      type: String,
      required: [true, 'A company must have a name']
    },
    cif: {
      type: String,
      required: [true, 'A company must have a CIF'],
      unique: true
    },
    address: {
      street: String,
      number: String,
      postal: String,
      city: String,
      province: String
    },
    logo: String,
    isFreelance: {
      type: Boolean,
      default: false
    },
    deleted: {
      type: Boolean,
      default: false,
      select: false
    }
  },
  {
    timestamps: true
  }
);

companySchema.pre(/^find/, function () {
  this.find({ deleted: { $ne: true } });
});

export const Company = mongoose.model('Company', companySchema);
