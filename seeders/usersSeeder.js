import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const users = [
  { firstName: 'Alice', lastName: 'Martin', username: 'alice_martin', email: 'alice@taskflow.io', password: 'Password123!', role: 'admin', bio: 'Product lead and team architect', timezone: 'Europe/Paris' },
  { firstName: 'Bob', lastName: 'Johnson', username: 'bob_johnson', email: 'bob@taskflow.io', password: 'Password123!', role: 'manager', bio: 'Engineering manager with 8 years of experience', timezone: 'America/New_York' },
  { firstName: 'Clara', lastName: 'Dubois', username: 'clara_dubois', email: 'clara@taskflow.io', password: 'Password123!', role: 'member', bio: 'Frontend developer passionate about UX', timezone: 'Europe/Paris' },
  { firstName: 'David', lastName: 'Kim', username: 'david_kim', email: 'david@taskflow.io', password: 'Password123!', role: 'member', bio: 'Backend engineer, Node.js & MongoDB specialist', timezone: 'Asia/Seoul' },
  { firstName: 'Eva', lastName: 'Rodriguez', username: 'eva_rodriguez', email: 'eva@taskflow.io', password: 'Password123!', role: 'manager', bio: 'Design system lead and accessibility advocate', timezone: 'Europe/Madrid' },
  { firstName: 'Frank', lastName: 'Chen', username: 'frank_chen', email: 'frank@taskflow.io', password: 'Password123!', role: 'member', bio: 'DevOps engineer and cloud infrastructure expert', timezone: 'Asia/Shanghai' },
];

const seedUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');
    await User.deleteMany({});
    console.log('🗑️  Cleared existing users');
    const created = await User.insertMany(users);
    console.log(`👥 Seeded ${created.length} users`);
    created.forEach((u) => console.log(`  → ${u.email} (${u.role})`));
    await mongoose.disconnect();
    console.log('✅ Seeding complete');
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seedUsers();
