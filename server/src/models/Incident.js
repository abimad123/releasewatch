import mongoose from 'mongoose';
import { Schema } from 'mongose';

const incidentSchema = new Schema({
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  deploymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Deployment' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, minLength: 3, maxLength: 120 },
  description: { type: String, maxLength: 2000 },
  severity: { type: String, enum: ['critical', 'high', 'medium', 'low'], required: true },
  status: { type: String, enum: ['open', 'investigating', 'mitigated', 'resolved'], default: 'open' },
  rootCause: { type: String, maxLength: 1000 },
  detectedAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date },
  indexes: [],
}, {
  timestamps: true,
});

incidentSchema.index({ serviceId: 1, status: 1 });
incidentSchema.index({ owner: 1, status: 1 });
incidentSchema.index({ owner: 1, detectedAt: -1 });

export default mongoose.model('Incident', incidentSchema);
