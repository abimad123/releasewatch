import ActivityLog from '../models/ActivityLog.js';

export async function list(req, res, next) {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const filter = { actor: req.user._id };
    const [records, total] = await Promise.all([
      ActivityLog.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).populate('actor', 'name email').lean(),
      ActivityLog.countDocuments(filter),
    ]);
    res.json({ success: true, data: records, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (err) { next(err); }
}
