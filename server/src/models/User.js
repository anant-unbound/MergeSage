import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  githubId: { type: String, required: true, unique: true, index: true },
  username: { type: String, required: true },
  email: { type: String, default: null },
  avatarUrl: { type: String, default: '' },
  githubAccessToken: { type: String, required: true, select: false },
  plan: { type: String, enum: ['free', 'pro'], default: 'free' }
}, { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } });

export default mongoose.model('User', userSchema);
