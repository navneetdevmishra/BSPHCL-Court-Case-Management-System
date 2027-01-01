import mongoose from 'mongoose';

const lawyerSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Lawyer full name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
    },
    barRegNo: {
      type: String,
      required: [true, 'Bar registration number is required'],
      unique: true,
      trim: true,
    },
    specialty: {
      type: String,
      required: [true, 'Specialty is required'],
      trim: true,
    },
    courtSpecialization: {
      type: String,
      required: [true, 'Court specialization is required'],
      trim: true,
    },
    activeCasesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

lawyerSchema.index({ fullName: 1 });
lawyerSchema.index({ courtSpecialization: 1 });
lawyerSchema.index({ isActive: 1 });

export default mongoose.model('Lawyer', lawyerSchema);
