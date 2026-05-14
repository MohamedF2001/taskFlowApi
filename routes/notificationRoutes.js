import express from 'express';
import { getNotifications, markAsRead, markAllAsRead, deleteNotification, clearAllNotifications } from '../controllers/notificationController.js';
import { verifyToken } from '../middlewares/auth.js';
import validateObjectId from '../middlewares/validateObjectId.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', getNotifications);
router.put('/read-all', markAllAsRead);
router.delete('/clear-all', clearAllNotifications);
router.put('/:id/read', validateObjectId(), markAsRead);
router.delete('/:id', validateObjectId(), deleteNotification);

export default router;
