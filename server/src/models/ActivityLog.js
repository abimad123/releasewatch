import mongoose from 'mongoose';
const { Schema } = mongoose;

const activityLogSchema = new Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  entityType: { type: String, enum: ['Service', 'Deployment', 'Incident'], required: true },
  entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
  metadata: { type: Schema.Types.Mixed },
}, {
  timestamps: true,
});

activityLogSchema.statics.record = async function ({ actor, action, entityType, entityId, serviceId, metadata = {} }) {
  try {
    await this.create({ actor, action, entityType, entityId, serviceId, metadata });
  } catch (err) {
    // Activity logging must never break business operations.
    console.error('[ActivityLog] failed to record:', err);
  }
};

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ actor: 1, createdAt: -1 });
activityLogSchema.index({ serviceId: 1, createdAt: -1 });

export default mongoose.model('ActivityLog', activityLogSchema);