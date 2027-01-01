import mongoose from 'mongoose';

export const COURT_NAMES = ['Patna High Court', 'District Court', 'CGRF'];
export const CASE_CATEGORIES = ['Billing', 'Service', 'Land/ROW', 'Tender'];
export const CASE_STATUSES = ['Pending', 'Stayed', 'Disposed'];
export const DOC_APPROVAL_STATUSES = ['Pending Review', 'Approved', 'Rejected'];

const hearingSchema = new mongoose.Schema(
  {
    hearingDate: {
      type: Date,
      required: [true, 'Hearing date is required'],
    },
    courtRoomNo: {
      type: String,
      trim: true,
      default: '',
    },
    remarksSummary: {
      type: String,
      required: [true, 'Hearing remarks summary is required'],
      trim: true,
    },
    nextDateGiven: {
      type: Date,
      default: null,
    },
    hearingStatus: {
      type: String,
      enum: CASE_STATUSES,
      default: 'Pending',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedByName: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    _id: true,
  }
);

const documentSchema = new mongoose.Schema(
  {
    fileName: {
      type: String,
      required: [true, 'File name is required'],
      trim: true,
    },
    docType: {
      type: String,
      trim: true,
      default: 'Court Order',
    },
    fileUrl: {
      type: String,
      required: [true, 'File URL is required'],
      trim: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    uploadedByName: {
      type: String,
      trim: true,
      default: '',
    },
    approvalStatus: {
      type: String,
      enum: DOC_APPROVAL_STATUSES,
      default: 'Pending Review',
    },
    reviewRemarks: {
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
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
  }
);

const caseSchema = new mongoose.Schema(
  {
    caseNumber: {
      type: String,
      required: [true, 'Case number is required'],
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Case title is required'],
      trim: true,
    },
    courtName: {
      type: String,
      required: [true, 'Court name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Case category is required'],
      trim: true,
    },
    department: {
      type: String,
      trim: true,
      default: 'Legal Cell',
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
    filingDate: {
      type: Date,
      required: [true, 'Filing date is required'],
    },
    status: {
      type: String,
      enum: {
        values: CASE_STATUSES,
        message: 'Status must be Pending, Stayed, or Disposed',
      },
      default: 'Pending',
    },
    nextHearingDate: {
      type: Date,
      default: null,
    },
    lawyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lawyer',
      default: null,
    },
    lawyerName: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    hearings: {
      type: [hearingSchema],
      default: [],
    },
    documents: {
      type: [documentSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

caseSchema.index({ courtName: 1, status: 1 });
caseSchema.index({ category: 1 });
caseSchema.index({ nextHearingDate: 1 });
caseSchema.index({ lawyerId: 1 });

export default mongoose.model('Case', caseSchema);
