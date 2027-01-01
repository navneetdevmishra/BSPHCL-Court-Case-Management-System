import mongoose from 'mongoose';

const masterItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['court', 'category'],
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Master item name is required'],
      trim: true,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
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

masterItemSchema.index({ type: 1, name: 1 }, { unique: true });

export default mongoose.model('MasterItem', masterItemSchema);
