import mongoose from 'mongoose';
const { Schema } = mongoose;

const serviceSchema = new Schema({
  name: { type: String, required: true, trim: true, minLength: 2, maxLength: 80 },
  description: { type: String, required: true, trim: true, maxLength: 500 },
  environment: { type: String, required: true, enum: ['production', 'staging', 'development'] },
  repositoryUrl: { type: String },
  status: { type: String, enum: ['healthy', 'degraded', 'down', 'maintenance', 'unknown'], default: 'unknown' },
  healthNote: { type: String, maxLength: 300 },
  lastHealthCheckAt: { type: Date },
  tags: [{ type: String }],
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, {
  timestamps: true,
});

serviceSchema.index({ owner: 1, name: 1 });
serviceSchema.index({ owner: 1, status: 1 });

export default mongoose.model('Service', serviceSchema);