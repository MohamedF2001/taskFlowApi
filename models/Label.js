import mongoose from 'mongoose';

const labelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    color: { type: String, required: true, default: '#6366f1' },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

labelSchema.index({ team: 1 });
labelSchema.index({ team: 1, name: 1 }, { unique: true });

const Label = mongoose.model('Label', labelSchema);
export default Label;
