import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import Attachment from '../models/Attachment.js';
import { cloudinary } from '../config/cloudinary.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';

const createNotifications = async (userIds, senderId, type, title, message, entityId) => {
  const notifications = userIds
    .filter((id) => id.toString() !== senderId.toString())
    .map((recipient) => ({ recipient, sender: senderId, type, title, message, entityType: 'task', entityId }));
  if (notifications.length > 0) await Notification.insertMany(notifications);
};

export const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate, assignedTo, team, labels, estimatedTime } = req.body;
    if (!title || !team) return res.status(400).json({ success: false, message: 'Title and team are required' });
    const task = await Task.create({ title, description, status, priority, dueDate, assignedTo: assignedTo || [], team, labels: labels || [], estimatedTime, createdBy: req.user._id });
    if (assignedTo?.length > 0) {
      await createNotifications(assignedTo, req.user._id, 'task_assigned', 'New Task Assigned', `You have been assigned to: ${title}`, task._id);
    }
    await ActivityLog.create({ user: req.user._id, action: 'task_created', entityType: 'task', entityId: task._id, metadata: { title }, ipAddress: req.ip, userAgent: req.headers['user-agent'] });
    const populated = await task.populate([{ path: 'assignedTo', select: 'firstName lastName avatar' }, { path: 'createdBy', select: 'firstName lastName' }, { path: 'labels' }]);
    console.log(`📋 Task created: ${task.title}`);
    res.status(201).json({ success: true, message: 'Task created', data: { task: populated } });
  } catch (error) {
    next(error);
  }
};

export const getTasks = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { team, status, priority, assignedTo, search, archived } = req.query;
    const filter = { archived: archived === 'true' };
    if (team) filter.team = team;
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (search) filter.$text = { $search: search };
    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate('assignedTo', 'firstName lastName avatar')
        .populate('createdBy', 'firstName lastName')
        .populate('labels')
        .populate('team', 'name slug')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Task.countDocuments(filter),
    ]);
    res.json({ success: true, data: { tasks, pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'firstName lastName avatar email')
      .populate('createdBy', 'firstName lastName avatar')
      .populate('labels')
      .populate('team', 'name slug')
      .populate({ path: 'attachments', populate: { path: 'uploadedBy', select: 'firstName lastName' } });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, data: { task } });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate, assignedTo, labels, estimatedTime, spentTime } = req.body;
    const previousTask = await Task.findById(req.params.id);
    if (!previousTask) return res.status(404).json({ success: false, message: 'Task not found' });
    const updateData = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (status) updateData.status = status;
    if (priority) updateData.priority = priority;
    if (dueDate !== undefined) updateData.dueDate = dueDate;
    if (assignedTo) updateData.assignedTo = assignedTo;
    if (labels) updateData.labels = labels;
    if (estimatedTime !== undefined) updateData.estimatedTime = estimatedTime;
    if (spentTime !== undefined) updateData.spentTime = spentTime;
    if (req.file) {
      if (previousTask.coverImagePublicId) await cloudinary.uploader.destroy(previousTask.coverImagePublicId);
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: 'taskflow/covers' }, (err, res) => {
          if (err) reject(err);
          else resolve(res);
        });
        stream.end(req.file.buffer);
      });
      updateData.coverImage = result.secure_url;
      updateData.coverImagePublicId = result.public_id;
    }
    const task = await Task.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true })
      .populate('assignedTo', 'firstName lastName avatar')
      .populate('labels');
    if (status === 'completed' && previousTask.status !== 'completed') {
      const recipients = task.assignedTo.map((u) => u._id);
      if (recipients.length > 0) {
        await createNotifications(recipients, req.user._id, 'task_completed', 'Task Completed', `Task "${task.title}" has been marked as completed`, task._id);
      }
    }
    if (assignedTo?.length > 0) {
      const newAssignees = assignedTo.filter((id) => !previousTask.assignedTo.map((u) => u.toString()).includes(id.toString()));
      if (newAssignees.length > 0) {
        await createNotifications(newAssignees, req.user._id, 'task_assigned', 'Task Assigned', `You have been assigned to: ${task.title}`, task._id);
      }
    }
    await ActivityLog.create({ user: req.user._id, action: 'task_updated', entityType: 'task', entityId: task._id, metadata: updateData, ipAddress: req.ip, userAgent: req.headers['user-agent'] });
    res.json({ success: true, message: 'Task updated', data: { task } });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, { archived: true }, { new: true });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    console.log(`🗑️  Task archived: ${task.title}`);
    res.json({ success: true, message: 'Task archived successfully' });
  } catch (error) {
    next(error);
  }
};

export const uploadAttachment = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file provided' });
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder: 'taskflow/attachments', resource_type: 'auto' }, (err, res) => {
        if (err) reject(err);
        else resolve(res);
      });
      stream.end(req.file.buffer);
    });
    const attachment = await Attachment.create({
      fileName: req.file.originalname,
      fileUrl: result.secure_url,
      filePublicId: result.public_id,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      uploadedBy: req.user._id,
      task: req.params.id,
    });
    await Task.findByIdAndUpdate(req.params.id, { $push: { attachments: attachment._id } });
    res.status(201).json({ success: true, message: 'Attachment uploaded', data: { attachment } });
  } catch (error) {
    next(error);
  }
};

export const deleteAttachment = async (req, res, next) => {
  try {
    const attachment = await Attachment.findById(req.params.attachmentId);
    if (!attachment) return res.status(404).json({ success: false, message: 'Attachment not found' });
    await cloudinary.uploader.destroy(attachment.filePublicId, { resource_type: 'auto' });
    await Attachment.findByIdAndDelete(req.params.attachmentId);
    await Task.findByIdAndUpdate(req.params.id, { $pull: { attachments: req.params.attachmentId } });
    res.json({ success: true, message: 'Attachment deleted' });
  } catch (error) {
    next(error);
  }
};
