import Comment from '../models/Comment.js';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';

export const createComment = async (req, res, next) => {
  try {
    const { content, mentions } = req.body;
    if (!content) return res.status(400).json({ success: false, message: 'Comment content is required' });
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    const comment = await Comment.create({ task: req.params.taskId, author: req.user._id, content, mentions: mentions || [] });
    const notifyUsers = [...(task.assignedTo || [])];
    if (task.createdBy.toString() !== req.user._id.toString()) notifyUsers.push(task.createdBy);
    const uniqueRecipients = [...new Set(notifyUsers.map((u) => u.toString()))].filter((id) => id !== req.user._id.toString());
    if (uniqueRecipients.length > 0) {
      await Notification.insertMany(uniqueRecipients.map((recipient) => ({
        recipient,
        sender: req.user._id,
        type: 'comment_added',
        title: 'New Comment',
        message: `${req.user.firstName} commented on "${task.title}"`,
        entityType: 'task',
        entityId: task._id,
      })));
    }
    await ActivityLog.create({ user: req.user._id, action: 'comment_created', entityType: 'comment', entityId: comment._id, metadata: { taskId: task._id }, ipAddress: req.ip, userAgent: req.headers['user-agent'] });
    const populated = await comment.populate([{ path: 'author', select: 'firstName lastName avatar' }, { path: 'mentions', select: 'firstName lastName' }]);
    console.log(`💬 Comment added to task: ${task.title}`);
    res.status(201).json({ success: true, message: 'Comment created', data: { comment: populated } });
  } catch (error) {
    next(error);
  }
};

export const getTaskComments = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [comments, total] = await Promise.all([
      Comment.find({ task: req.params.taskId })
        .populate('author', 'firstName lastName avatar')
        .populate('mentions', 'firstName lastName')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: 1 }),
      Comment.countDocuments({ task: req.params.taskId }),
    ]);
    res.json({ success: true, data: { comments, pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const updateComment = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ success: false, message: 'Content is required' });
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only edit your own comments' });
    }
    const updated = await Comment.findByIdAndUpdate(req.params.id, { content, edited: true, editedAt: new Date() }, { new: true }).populate('author', 'firstName lastName avatar');
    res.json({ success: true, message: 'Comment updated', data: { comment: updated } });
  } catch (error) {
    next(error);
  }
};

export const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
    const isAuthor = comment.author.toString() === req.user._id.toString();
    const isManagerOrAdmin = ['admin', 'manager'].includes(req.user.role);
    if (!isAuthor && !isManagerOrAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this comment' });
    }
    await Comment.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Comment deleted' });
  } catch (error) {
    next(error);
  }
};
