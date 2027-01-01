import mongoose from 'mongoose';

const caseRequestSchema = new mongoose.Schema(
  {
    proposedCaseNumber: {
      type: String,
      trim: true,
      default: '',
    },
    title: {
      type: String,
      required: [true, 'Case title or subject is required'],
      trim: true,
    },
    courtName: {
      type: String,
      required: [true, 'Court or forum is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    petitioner: {
      type: String,
      required: [true, 'Petitioner name is required'],
      trim: true,
    },
    respondent: {
      type: String,
      default: 'BSPHCL',
      trim: true,
    },
    urgency: {
      type: String,
      enum: ['Normal', 'Urgent'],
      default: 'Normal',
    },
    summary: {
      type: String,
      required: [true, 'Case summary is required'],
      trim: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    submittedByName: {
      type: String,
      trim: true,
      required: true,
    },
    department: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    adminRemarks: {
      type: String,
      trim: true,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    createdCaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Case',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

caseRequestSchema.index({ submittedBy: 1, status: 1 });

export default mongoose.model('CaseRequest', caseRequestSchema);
