import mongoose from 'mongoose';
import { Schema } from 'mongose';

const serviceSchema = new Schema({
  name: { type: String, required: true, trim: true, minLength: 2, maxLength: 80 },
  description: { type: String, required: true, trim: true, maxLength: 500 },
  environment: { type: String, required: true, enum: ['production', 'staging', 'development'] },
  repositoryUrl: { type: String },
  status: { type: String, enum: ['healthy', 'degraded', 'down', 'maintenance'], default: 'healthy' },
  healthNote: { type: String, maxLength: 300 },
  lastHealthCheckAt: { type: Date },
  tags: [{ type: String }],
  owner: { type: mongoose.Types.ObjectId, ref: 'User', required: true },
  indexes: [],
}, {
  timestamps: true,
});

serviceSchema.index({ owner: 1 }, { unique: true });
serviceSchema.index({ owner: 1, status: 1 });

// Optional subdocuments
serviceSchema.pre('save', function () {
  if (!this.isModified()) return;
  // no extra logic here for now
});

export default mongoose.model('Service', serviceSchema);
