import Invitation from '../models/Invitation.js';
import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';

export const sendInvitation = async (req, res, next) => {
  try {
    const { email, teamId } = req.body;
    if (!email || !teamId) return res.status(400).json({ success: false, message: 'Email and teamId are required' });
    const team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    const existingInvite = await Invitation.findOne({ email, team: teamId, status: 'pending' });
    if (existingInvite) return res.status(409).json({ success: false, message: 'A pending invitation already exists for this email' });
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      const isMember = await TeamMember.findOne({ team: teamId, user: existingUser._id });
      if (isMember) return res.status(409).json({ success: false, message: 'User is already a team member' });
    }
    const invitation = await Invitation.create({ email, team: teamId, invitedBy: req.user._id });
    if (existingUser) {
      await Notification.create({
        recipient: existingUser._id,
        sender: req.user._id,
        type: 'invitation_received',
        title: 'Team Invitation',
        message: `${req.user.firstName} invited you to join "${team.name}"`,
        entityType: 'invitation',
        entityId: invitation._id,
      });
    }
    console.log(`📨 Invitation sent to: ${email} for team: ${team.name}`);
    res.status(201).json({ success: true, message: 'Invitation sent', data: { invitation } });
  } catch (error) {
    next(error);
  }
};

export const acceptInvitation = async (req, res, next) => {
  try {
    const { token } = req.params;
    const invitation = await Invitation.findOne({ token, status: 'pending' }).populate('team');
    if (!invitation) return res.status(404).json({ success: false, message: 'Invalid or expired invitation' });
    if (invitation.expiresAt < new Date()) {
      await Invitation.findByIdAndUpdate(invitation._id, { status: 'expired' });
      return res.status(410).json({ success: false, message: 'Invitation has expired' });
    }
    const user = await User.findOne({ email: invitation.email });
    if (!user) return res.status(404).json({ success: false, message: 'No account found for this invitation email' });
    const alreadyMember = await TeamMember.findOne({ team: invitation.team._id, user: user._id });
    if (!alreadyMember) {
      await TeamMember.create({ team: invitation.team._id, user: user._id, role: 'member', invitedBy: invitation.invitedBy });
      await Team.findByIdAndUpdate(invitation.team._id, { $inc: { membersCount: 1 } });
    }
    await Invitation.findByIdAndUpdate(invitation._id, { status: 'accepted' });
    console.log(`✅ Invitation accepted: ${invitation.email} joined ${invitation.team.name}`);
    res.json({ success: true, message: 'Invitation accepted successfully', data: { team: invitation.team } });
  } catch (error) {
    next(error);
  }
};

export const cancelInvitation = async (req, res, next) => {
  try {
    const invitation = await Invitation.findOneAndUpdate(
      { _id: req.params.id, invitedBy: req.user._id, status: 'pending' },
      { status: 'cancelled' },
      { new: true }
    );
    if (!invitation) return res.status(404).json({ success: false, message: 'Invitation not found or already processed' });
    res.json({ success: true, message: 'Invitation cancelled' });
  } catch (error) {
    next(error);
  }
};

export const getTeamInvitations = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status } = req.query;
    const filter = { team: req.params.teamId };
    if (status) filter.status = status;
    const [invitations, total] = await Promise.all([
      Invitation.find(filter).populate('invitedBy', 'firstName lastName').skip(skip).limit(limit).sort({ createdAt: -1 }),
      Invitation.countDocuments(filter),
    ]);
    res.json({ success: true, data: { invitations, pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};
