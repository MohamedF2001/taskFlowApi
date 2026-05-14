import express from 'express';
import { createTeam, getTeams, getTeamById, updateTeam, deleteTeam, addMember, removeMember } from '../controllers/teamController.js';
import { verifyToken, verifyAdmin, verifyManager } from '../middlewares/auth.js';
import upload from '../middlewares/upload.js';
import validateObjectId from '../middlewares/validateObjectId.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', getTeams);
router.post('/', verifyManager, upload.single('logo'), createTeam);
router.get('/:id', validateObjectId(), getTeamById);
router.put('/:id', validateObjectId(), verifyManager, upload.single('logo'), updateTeam);
router.delete('/:id', validateObjectId(), verifyAdmin, deleteTeam);
router.post('/:id/members', validateObjectId(), verifyManager, addMember);
router.delete('/:id/members/:userId', validateObjectId(), verifyManager, removeMember);

export default router;
