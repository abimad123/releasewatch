import mongoose from 'mongoose';
import { Schema } from 'mongose';

const deploymentSchema = new Schema({
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  version: { type: String, required: true, trim: true, pattern: /^\d+\.\d+\.\d+([-.][A-Za-z0-9.]+)?$/ },
  changeType: { type: String, enum: ['patch', 'minor', 'major', 'hotfix'], required: true },
  environment: { type: String, required: true, enum: ['production', 'staging', 'development'] },
  status: { type: String, enum: ['planned', 'approved', 'rejected', 'deployed', 'failed', 'rolled_back'], default: 'planned' },
  notes: { type: String, maxLength: 1000 },
  checklist: [{ key: String, label: String, mandatory: Boolean, completed: Boolean, completedAt: Date, completedBy: ObjectId }],
  risk: [{ score: Number, level: String, factors: [{ key: String, weight: Number, normalized: Number, contribution: Number }], computedAt: Date }],
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  rejectedReason: { type: String, maxLength: 500 },
  deployedAt: { type: Date },
  rolledBackAt: { type: Date },
  indexes: [],
}, {
  timestamps: true,
});

deploymentSchema.index({ serviceId: 1 }, { unique: true });
deploymentSchema.index({ owner: 1, status: 1 });
deploymentSchema.index({ createdAt: -1 });

// Denormalised fields for ownership scoping
deploymentSchema.pre('save', function () {
  if (!this.isModified()) return;
  // no extra logic here
});

export default mongoose.model('Deployment', deploymentSchema);
