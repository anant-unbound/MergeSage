import mongoose from 'mongoose';

const repositorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  githubRepoId: { type: Number, required: true },
  owner: { type: String, required: true },
  name: { type: String, required: true },
  fullName: { type: String, required: true },
  webhookId: { type: Number, required: true },
  isActive: { type: Boolean, default: true },
  connectedAt: { type: Date, default: Date.now }
}, { timestamps: true });

repositorySchema.index({ userId: 1, githubRepoId: 1 }, { unique: true });
repositorySchema.index({ githubRepoId: 1, isActive: 1 });
export default mongoose.model('Repository', repositorySchema);
