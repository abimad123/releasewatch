import mongoose from 'mongoose';
const { Schema } = mongoose;

const deploymentSchema = new Schema({
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  version: { type: String, required: true, trim: true, pattern: /^\d+\.\d+\.\d+([-.][A-Za-z0-9.]+)?$/ },
  changeType: { type: String, enum: ['patch', 'minor', 'major', 'hotfix'], required: true },
  environment: { type: String, required: true, enum: ['production', 'staging', 'development'] },
  status: { type: String, enum: ['planned', 'approved', 'rejected', 'deployed', 'failed', 'rolled_back'], default: 'planned' },
  notes: { type: String, maxLength: 1000 },
  checklist: [{ key: { type: String, required: true }, label: { type: String, required: true }, mandatory: { type: Boolean, default: true }, completed: { type: Boolean, default: false }, completedAt: Date, completedBy: { type: Schema.Types.ObjectId, ref: 'User' } }],
  risk: { // Single embedded object, not an array
    score: { type: Number, min: 0, max: 100 },
    level: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'] },
    factors: [{ key: String, weight: Number, normalized: Number, contribution: Number }],
    computedAt: { type: Date },
  },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  rejectedReason: { type: String, maxLength: 500 },
  deployedAt: { type: Date },
  rolledBackAt: { type: Date },
}, {
  timestamps: true,
});

deploymentSchema.index({ serviceId: 1 }); // non-unique: a service may have many deployments
deploymentSchema.index({ owner: 1, status: 1 });
deploymentSchema.index({ createdAt: -1 });

export default mongoose.model('Deployment', deploymentSchema);
