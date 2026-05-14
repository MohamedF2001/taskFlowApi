import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '', maxlength: 500 },
    logo: { type: String, default: '' },
    logoPublicId: { type: String, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    visibility: { type: String, enum: ['private', 'public'], default: 'private' },
    archived: { type: Boolean, default: false },
    membersCount: { type: Number, default: 1 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

teamSchema.index({ slug: 1 });
teamSchema.index({ owner: 1 });
teamSchema.index({ visibility: 1, archived: 1 });
teamSchema.index({ name: 'text', description: 'text' });

const Team = mongoose.model('Team', teamSchema);
export default Team;
