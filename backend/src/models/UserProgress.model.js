import mongoose from 'mongoose';

const userProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    sheetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sheet',
      required: true,
    },
    status: {
      type: String,
      enum: ['UNSOLVED', 'SOLVED', 'REVISIT'],
      default: 'UNSOLVED',
    },
    notes: {
      type: String,
      default: '',
    },
    solvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

userProgressSchema.index({ userId: 1, questionId: 1 }, { unique: true });
userProgressSchema.index({ userId: 1, sheetId: 1 });
userProgressSchema.index({ userId: 1, status: 1 });

export const UserProgress = mongoose.model('UserProgress', userProgressSchema);
