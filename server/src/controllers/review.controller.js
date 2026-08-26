import Review from '../models/Review.js';
import Repository from '../models/Repository.js';

export async function getReviewStats(req, res, next) {
  try {
    const [totalReviews, issueResult, reposConnected] = await Promise.all([
      Review.countDocuments({ userId: req.user.id }),
      Review.aggregate([{ $match: { userId: req.user._id } }, { $project: { count: { $size: '$parsedComments' } } }, { $group: { _id: null, total: { $sum: '$count' } } }]),
      Repository.countDocuments({ userId: req.user.id, isActive: true })
    ]);
    return res.json({ success: true, data: { totalReviews, issuesFound: issueResult[0]?.total || 0, reposConnected } });
  } catch (error) { return next(error); }
}

export async function listReviews(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const query = { userId: req.user.id };
    const [reviews, total] = await Promise.all([
      Review.find(query).populate('repositoryId', 'fullName').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Review.countDocuments(query)
    ]);
    return res.json({ success: true, data: reviews, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return next(error); }
}

export async function getReview(req, res, next) {
  try {
    const review = await Review.findOne({ _id: req.params.id, userId: req.user.id }).populate('repositoryId', 'fullName owner name');
    if (!review) return res.status(404).json({ success: false, error: 'Review not found' });
    return res.json({ success: true, data: review });
  } catch (error) { return next(error); }
}
