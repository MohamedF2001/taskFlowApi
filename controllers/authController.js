import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import ActivityLog from '../models/ActivityLog.js';
import { cloudinary } from '../config/cloudinary.js';

export const register = async (req, res, next) => {
  try {
    const { firstName, lastName, username, email, password, timezone } = req.body;
    if (!firstName || !lastName || !username || !email || !password) {
      return res.status(400).json({ success: false, message: 'All required fields must be provided' });
    }
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email or username already taken' });
    }
    const user = await User.create({ firstName, lastName, username, email, password, timezone });
    const token = generateToken(user._id, user.role);
    console.log(`✅ New user registered: ${user.email}`);
    res.status(201).json({ success: true, message: 'Registration successful', data: { user, token } });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }
    user.lastLogin = new Date();
    await user.save();
    const token = generateToken(user._id, user.role);
    await ActivityLog.create({
      user: user._id,
      action: 'user_login',
      entityType: 'user',
      entityId: user._id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    console.log(`🔑 User logged in: ${user.email}`);
    res.json({ success: true, message: 'Login successful', data: { user, token } });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, bio, timezone, preferences } = req.body;
    const updateData = {};
    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;
    if (bio !== undefined) updateData.bio = bio;
    if (timezone) updateData.timezone = timezone;
    if (preferences) updateData.preferences = { ...req.user.preferences, ...preferences };

    if (req.file) {
      if (req.user.avatarPublicId) {
        await cloudinary.uploader.destroy(req.user.avatarPublicId);
      }
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: 'taskflow/avatars' }, (err, res) => {
          if (err) reject(err);
          else resolve(res);
        });
        stream.end(req.file.buffer);
      });
      updateData.avatar = result.secure_url;
      updateData.avatarPublicId = result.public_id;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });
    res.json({ success: true, message: 'Profile updated', data: { user } });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new password are required' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    await user.save();
    console.log(`🔒 Password changed for: ${user.email}`);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};
