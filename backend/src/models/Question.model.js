import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    sheetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sheet',
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['EASY', 'MEDIUM', 'HARD'],
      required: true,
    },
    platformUrl: {
      type: String,
      required: true,
      trim: true,
    },
    leetcodeSlug: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
      index: true,
    },
    companyTags: {
      type: [String],
      default: [],
    },
    orderIndex: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

questionSchema.index({ sheetId: 1, topic: 1, orderIndex: 1 });

export const Question = mongoose.model('Question', questionSchema);
