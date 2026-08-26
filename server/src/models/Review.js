import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  file: { type: String, required: true },
  line: { type: Number, required: true },
  severity: { type: String, enum: ['error', 'warning', 'suggestion'], required: true },
  comment: { type: String, required: true }
}, { _id: false });

const reviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  repositoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Repository', required: true, index: true },
  prNumber: { type: Number, required: true },
  prTitle: { type: String, required: true },
  prUrl: { type: String, required: true },
  headSha: { type: String, required: true },
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  geminiRawResponse: { type: String, default: '' },
  parsedComments: { type: [commentSchema], default: [] },
  commentsPosted: { type: Number, default: 0 },
  processingTimeMs: { type: Number, default: 0 },
  failureReason: { type: String, select: false }
}, { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } });

reviewSchema.index({ repositoryId: 1, prNumber: 1, headSha: 1 }, { unique: true });
export default mongoose.model('Review', reviewSchema);
