import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import User from '../models/User.js';
import Label from '../models/Label.js';

dotenv.config();

const seedTeams = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');
    const admin = await User.findOne({ role: 'admin' });
    const manager = await User.findOne({ role: 'manager' });
    const members = await User.find({ role: 'member' });
    if (!admin || !manager) {
      console.error('❌ Run usersSeeder first');
      process.exit(1);
    }
    await Team.deleteMany({});
    await TeamMember.deleteMany({});
    await Label.deleteMany({});
    console.log('🗑️  Cleared existing teams');
    const teamsData = [
      { name: 'Engineering', slug: 'engineering', description: 'Core product development team', visibility: 'private', owner: admin._id, createdBy: admin._id },
      { name: 'Design', slug: 'design', description: 'UX/UI design and brand identity', visibility: 'private', owner: manager._id, createdBy: manager._id },
      { name: 'Marketing', slug: 'marketing', description: 'Growth, content and campaigns', visibility: 'public', owner: manager._id, createdBy: manager._id },
    ];
    const teams = await Team.insertMany(teamsData);
    console.log(`🏢 Seeded ${teams.length} teams`);
    const memberships = [
      { team: teams[0]._id, user: admin._id, role: 'owner', invitedBy: admin._id },
      { team: teams[0]._id, user: manager._id, role: 'manager', invitedBy: admin._id },
      { team: teams[0]._id, user: members[0]._id, role: 'member', invitedBy: admin._id },
      { team: teams[0]._id, user: members[1]._id, role: 'member', invitedBy: admin._id },
      { team: teams[1]._id, user: manager._id, role: 'owner', invitedBy: manager._id },
      { team: teams[1]._id, user: members[2]?._id || members[0]._id, role: 'member', invitedBy: manager._id },
      { team: teams[2]._id, user: admin._id, role: 'owner', invitedBy: admin._id },
    ];
    await TeamMember.insertMany(memberships);
    await Team.findByIdAndUpdate(teams[0]._id, { membersCount: 4 });
    await Team.findByIdAndUpdate(teams[1]._id, { membersCount: 2 });
    await Team.findByIdAndUpdate(teams[2]._id, { membersCount: 1 });
    console.log(`👥 Seeded ${memberships.length} memberships`);
    const labelsData = [
      { name: 'Bug', color: '#ef4444', team: teams[0]._id, createdBy: admin._id },
      { name: 'Feature', color: '#6366f1', team: teams[0]._id, createdBy: admin._id },
      { name: 'Enhancement', color: '#10b981', team: teams[0]._id, createdBy: admin._id },
      { name: 'Documentation', color: '#f59e0b', team: teams[0]._id, createdBy: admin._id },
      { name: 'Design', color: '#ec4899', team: teams[1]._id, createdBy: manager._id },
      { name: 'Review', color: '#8b5cf6', team: teams[1]._id, createdBy: manager._id },
    ];
    const labels = await Label.insertMany(labelsData);
    console.log(`🏷️  Seeded ${labels.length} labels`);
    await mongoose.disconnect();
    console.log('✅ Teams seeding complete');
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seedTeams();
