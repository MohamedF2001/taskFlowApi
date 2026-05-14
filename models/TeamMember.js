import mongoose from 'mongoose';

const teamMemberSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'manager', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    permissions: {
      canCreateTask: { type: Boolean, default: true },
      canDeleteTask: { type: Boolean, default: false },
      canManageMembers: { type: Boolean, default: false },
      canManageSettings: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

teamMemberSchema.index({ team: 1, user: 1 }, { unique: true });
teamMemberSchema.index({ team: 1 });
teamMemberSchema.index({ user: 1 });

const TeamMember = mongoose.model('TeamMember', teamMemberSchema);
export default TeamMember;
