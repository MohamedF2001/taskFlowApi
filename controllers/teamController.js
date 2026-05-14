import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import ActivityLog from '../models/ActivityLog.js';
import { cloudinary } from '../config/cloudinary.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';
import slugify from 'slugify';

export const createTeam = async (req, res, next) => {
  try {
    const { name, description, visibility } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Team name is required' });
    let slug = slugify(name, { lower: true, strict: true });
    const existing = await Team.findOne({ slug });
    if (existing) slug = `${slug}-${Date.now()}`;
    let logo = '';
    let logoPublicId = '';
    if (req.file) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: 'taskflow/teams' }, (err, res) => {
          if (err) reject(err);
          else resolve(res);
        });
        stream.end(req.file.buffer);
      });
      logo = result.secure_url;
      logoPublicId = result.public_id;
    }
    const team = await Team.create({ name, slug, description, visibility, logo, logoPublicId, owner: req.user._id, createdBy: req.user._id });
    await TeamMember.create({ team: team._id, user: req.user._id, role: 'owner', invitedBy: req.user._id });
    await ActivityLog.create({ user: req.user._id, action: 'team_created', entityType: 'team', entityId: team._id, ipAddress: req.ip, userAgent: req.headers['user-agent'] });
    console.log(`🏢 Team created: ${team.name}`);
    res.status(201).json({ success: true, message: 'Team created', data: { team } });
  } catch (error) {
    next(error);
  }
};

export const getTeams = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, visibility } = req.query;
    const memberTeams = await TeamMember.find({ user: req.user._id }).distinct('team');
    const filter = { _id: { $in: memberTeams }, archived: false };
    if (search) filter.$text = { $search: search };
    if (visibility) filter.visibility = visibility;
    const [teams, total] = await Promise.all([
      Team.find(filter).populate('owner', 'firstName lastName avatar').skip(skip).limit(limit).sort({ createdAt: -1 }),
      Team.countDocuments(filter),
    ]);
    res.json({ success: true, data: { teams, pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const getTeamById = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id).populate('owner', 'firstName lastName avatar email');
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    const members = await TeamMember.find({ team: team._id }).populate('user', 'firstName lastName avatar email');
    res.json({ success: true, data: { team, members } });
  } catch (error) {
    next(error);
  }
};

export const updateTeam = async (req, res, next) => {
  try {
    const { name, description, visibility } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (visibility) updateData.visibility = visibility;
    if (req.file) {
      const existing = await Team.findById(req.params.id);
      if (existing?.logoPublicId) await cloudinary.uploader.destroy(existing.logoPublicId);
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: 'taskflow/teams' }, (err, res) => {
          if (err) reject(err);
          else resolve(res);
        });
        stream.end(req.file.buffer);
      });
      updateData.logo = result.secure_url;
      updateData.logoPublicId = result.public_id;
    }
    const team = await Team.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    res.json({ success: true, message: 'Team updated', data: { team } });
  } catch (error) {
    next(error);
  }
};

export const deleteTeam = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (team.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the team owner or admin can delete this team' });
    }
    await Team.findByIdAndUpdate(req.params.id, { archived: true });
    console.log(`🗑️  Team archived: ${team.name}`);
    res.json({ success: true, message: 'Team archived successfully' });
  } catch (error) {
    next(error);
  }
};

export const addMember = async (req, res, next) => {
  try {
    const { userId, role } = req.body;
    if (!userId) return res.status(400).json({ success: false, message: 'User ID is required' });
    const existing = await TeamMember.findOne({ team: req.params.id, user: userId });
    if (existing) return res.status(409).json({ success: false, message: 'User is already a member' });
    const member = await TeamMember.create({ team: req.params.id, user: userId, role: role || 'member', invitedBy: req.user._id });
    await Team.findByIdAndUpdate(req.params.id, { $inc: { membersCount: 1 } });
    const populated = await member.populate('user', 'firstName lastName avatar email');
    res.status(201).json({ success: true, message: 'Member added', data: { member: populated } });
  } catch (error) {
    next(error);
  }
};

export const removeMember = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (team.owner.toString() === req.params.userId) {
      return res.status(400).json({ success: false, message: 'Cannot remove the team owner. Transfer ownership first.' });
    }
    await TeamMember.findOneAndDelete({ team: req.params.id, user: req.params.userId });
    await Team.findByIdAndUpdate(req.params.id, { $inc: { membersCount: -1 } });
    res.json({ success: true, message: 'Member removed' });
  } catch (error) {
    next(error);
  }
};
