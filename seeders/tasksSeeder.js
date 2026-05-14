import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import Team from '../models/Team.js';
import Label from '../models/Label.js';

dotenv.config();

const seedTasks = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');
    const users = await User.find();
    const team = await Team.findOne({ slug: 'engineering' });
    const labels = await Label.find({ team: team?._id });
    if (!team || users.length === 0) {
      console.error('❌ Run usersSeeder and teamsSeeder first');
      process.exit(1);
    }
    await Task.deleteMany({});
    await Comment.deleteMany({});
    console.log('🗑️  Cleared existing tasks');
    const tasksData = [
      { title: 'Set up CI/CD pipeline', description: 'Configure GitHub Actions for automated testing and deployment to staging and production environments.', status: 'completed', priority: 'high', dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), assignedTo: [users[0]._id, users[1]._id], team: team._id, labels: labels.slice(0, 1).map((l) => l._id), estimatedTime: 8, spentTime: 9, createdBy: users[0]._id },
      { title: 'Implement JWT authentication', description: 'Build a secure JWT-based authentication system with refresh tokens and role-based access control.', status: 'in_progress', priority: 'urgent', dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), assignedTo: [users[1]._id], team: team._id, labels: labels.slice(1, 2).map((l) => l._id), estimatedTime: 12, spentTime: 6, createdBy: users[0]._id },
      { title: 'Design database schema', description: 'Define MongoDB collections, relationships, indexes and validation rules for the core domain models.', status: 'completed', priority: 'high', dueDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), completedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), assignedTo: [users[2]._id], team: team._id, labels: [labels[1]?._id].filter(Boolean), estimatedTime: 6, spentTime: 5, createdBy: users[0]._id },
      { title: 'Build notification system', description: 'Real-time notifications for task assignments, comments, and deadline reminders using Socket.io.', status: 'todo', priority: 'medium', dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), assignedTo: [users[2]._id, users[3]._id], team: team._id, labels: [labels[1]?._id].filter(Boolean), estimatedTime: 10, spentTime: 0, createdBy: users[1]._id },
      { title: 'Write API documentation', description: 'Document all API endpoints using Swagger/OpenAPI 3.0 with request/response examples and authentication details.', status: 'review', priority: 'medium', dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), assignedTo: [users[0]._id], team: team._id, labels: [labels[3]?._id].filter(Boolean), estimatedTime: 4, spentTime: 3, createdBy: users[0]._id },
      { title: 'Fix avatar upload bug', description: 'Users report that uploading a new avatar sometimes fails silently without error feedback.', status: 'in_progress', priority: 'high', dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), assignedTo: [users[3]._id], team: team._id, labels: [labels[0]?._id].filter(Boolean), estimatedTime: 3, spentTime: 1, createdBy: users[1]._id },
      { title: 'Add pagination to all list endpoints', description: 'Implement cursor-based and offset pagination across all collection endpoints with consistent response format.', status: 'todo', priority: 'low', dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), assignedTo: [], team: team._id, labels: [labels[2]?._id].filter(Boolean), estimatedTime: 5, spentTime: 0, createdBy: users[0]._id },
      { title: 'Performance audit and optimization', description: 'Profile MongoDB queries, identify N+1 problems, add missing indexes and optimize slow endpoints.', status: 'todo', priority: 'medium', dueDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000), assignedTo: [users[1]._id], team: team._id, labels: [], estimatedTime: 8, spentTime: 0, createdBy: users[0]._id },
    ];
    const tasks = await Task.insertMany(tasksData);
    console.log(`📋 Seeded ${tasks.length} tasks`);
    const commentsData = [
      { task: tasks[0]._id, author: users[1]._id, content: 'Pipeline is live! Deployment to staging works perfectly. Will monitor for 24h before enabling prod auto-deploy.' },
      { task: tasks[0]._id, author: users[0]._id, content: 'Great work @bob. Let\'s also add Slack notifications for failed builds.' },
      { task: tasks[1]._id, author: users[0]._id, content: 'Remember to implement token refresh logic. Access tokens should expire in 15 minutes.' },
      { task: tasks[1]._id, author: users[1]._id, content: 'On it. Also adding rate limiting on the auth endpoints to prevent brute force attacks.' },
      { task: tasks[4]._id, author: users[2]._id, content: 'Draft is ready for review. All endpoints are documented with examples.' },
      { task: tasks[5]._id, author: users[3]._id, content: 'Root cause found: Cloudinary stream timeout on slow connections. Working on a retry mechanism.' },
    ];
    const comments = await Comment.insertMany(commentsData);
    console.log(`💬 Seeded ${comments.length} comments`);
    await mongoose.disconnect();
    console.log('✅ Tasks seeding complete');
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seedTasks();
