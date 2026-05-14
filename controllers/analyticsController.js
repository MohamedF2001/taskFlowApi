import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Team from '../models/Team.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import Comment from '../models/Comment.js';
import TeamMember from '../models/TeamMember.js';

export const getDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [totalTasks, completedTasks, overdueTasks, inProgressTasks, totalUsers, totalTeams, recentActivity] = await Promise.all([
      Task.countDocuments({ archived: false }),
      Task.countDocuments({ status: 'completed', archived: false }),
      Task.countDocuments({ dueDate: { $lt: now }, status: { $ne: 'completed' }, archived: false }),
      Task.countDocuments({ status: 'in_progress', archived: false }),
      User.countDocuments({ isActive: true }),
      Team.countDocuments({ archived: false }),
      ActivityLog.find().populate('user', 'firstName lastName avatar').sort({ createdAt: -1 }).limit(10),
    ]);
    const completionRate = totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;
    const tasksByStatus = await Task.aggregate([
      { $match: { archived: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const tasksByPriority = await Task.aggregate([
      { $match: { archived: false } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);
    const tasksTrend = await Task.aggregate([
      { $match: { createdAt: { $gte: startOfMonth }, archived: false } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          created: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    res.json({
      success: true,
      data: {
        overview: { totalTasks, completedTasks, overdueTasks, inProgressTasks, totalUsers, totalTeams, completionRate: parseFloat(completionRate) },
        tasksByStatus,
        tasksByPriority,
        tasksTrend,
        recentActivity,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTeamAnalytics = async (req, res, next) => {
  try {
    const { teamId } = req.params;
    const team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    const [taskStats, memberStats, overdueTasksList] = await Promise.all([
      Task.aggregate([
        { $match: { team: team._id, archived: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      TeamMember.find({ team: teamId })
        .populate('user', 'firstName lastName avatar')
        .lean(),
      Task.find({ team: teamId, dueDate: { $lt: new Date() }, status: { $ne: 'completed' }, archived: false })
        .populate('assignedTo', 'firstName lastName')
        .sort({ dueDate: 1 })
        .limit(10),
    ]);
    const memberTaskCounts = await Task.aggregate([
      { $match: { team: team._id, archived: false } },
      { $unwind: '$assignedTo' },
      { $group: { _id: '$assignedTo', taskCount: { $sum: 1 }, completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { 'user.firstName': 1, 'user.lastName': 1, 'user.avatar': 1, taskCount: 1, completedCount: 1 } },
    ]);
    res.json({
      success: true,
      data: { team, taskStats, memberStats, memberTaskCounts, overdueTasksList },
    });
  } catch (error) {
    next(error);
  }
};

export const getUserProductivity = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [assignedTasks, completedTasks, activityLogs, commentsCount] = await Promise.all([
      Task.countDocuments({ assignedTo: userId, archived: false }),
      Task.countDocuments({ assignedTo: userId, status: 'completed', archived: false }),
      ActivityLog.find({ user: userId, createdAt: { $gte: last30Days } }).sort({ createdAt: -1 }).limit(20),
      Comment.countDocuments({ author: userId }),
    ]);
    const dailyActivity = await ActivityLog.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId), createdAt: { $gte: last30Days } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    res.json({
      success: true,
      data: { assignedTasks, completedTasks, completionRate: assignedTasks > 0 ? ((completedTasks / assignedTasks) * 100).toFixed(1) : 0, commentsCount, recentActivity: activityLogs, dailyActivity },
    });
  } catch (error) {
    next(error);
  }
};

export const getGlobalStats = async (req, res, next) => {
  try {
    const [usersCount, teamsCount, tasksCount, commentsCount] = await Promise.all([
      User.countDocuments({ isActive: true }),
      Team.countDocuments({ archived: false }),
      Task.countDocuments({ archived: false }),
      Comment.countDocuments(),
    ]);
    const newUsersThisMonth = await User.countDocuments({
      createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
    });
    res.json({
      success: true,
      data: { usersCount, teamsCount, tasksCount, commentsCount, newUsersThisMonth },
    });
  } catch (error) {
    next(error);
  }
};
