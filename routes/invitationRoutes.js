import express from 'express';
import { sendInvitation, acceptInvitation, cancelInvitation, getTeamInvitations } from '../controllers/invitationController.js';
import { verifyToken, verifyManager } from '../middlewares/auth.js';
import validateObjectId from '../middlewares/validateObjectId.js';

const router = express.Router();

router.get('/accept/:token', acceptInvitation);

router.use(verifyToken);

router.post('/', verifyManager, sendInvitation);
router.get('/team/:teamId', validateObjectId('teamId'), getTeamInvitations);
router.delete('/:id', validateObjectId(), cancelInvitation);

export default router;
