import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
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
    name: {
      type: String,
      required: [true, 'Project name is required']
    },
    projectCode: {
      type: String,
      required: [true, 'Project code is required']
    },
    address: {
      street: String,
      number: String,
      postal: String,
      city: String,
      province: String
    },
    email: {
      type: String,
      lowercase: true
    },
    notes: String,
    active: {
      type: Boolean,
      default: true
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

projectSchema.index({ company: 1, projectCode: 1 }, { unique: true });
projectSchema.index({ company: 1 });
projectSchema.index({ client: 1 });

projectSchema.pre(/^find/, function () {
  if (this.getOptions().includeDeleted) return;
  this.find({ deleted: { $ne: true } });
});

export const Project = mongoose.model('Project', projectSchema);
