import express from 'express';
import { getDashboard, getTeamAnalytics, getUserProductivity, getGlobalStats } from '../controllers/analyticsController.js';
import { verifyToken, verifyAdmin, verifyManager } from '../middlewares/auth.js';
import validateObjectId from '../middlewares/validateObjectId.js';

const router = express.Router();

router.use(verifyToken);

router.get('/dashboard', verifyManager, getDashboard);
router.get('/global', verifyAdmin, getGlobalStats);
router.get('/team/:teamId', validateObjectId('teamId'), verifyManager, getTeamAnalytics);
router.get('/user/:userId', validateObjectId('userId'), verifyManager, getUserProductivity);

export default router;
