import express from 'express';
import { createComment, getTaskComments, updateComment, deleteComment } from '../controllers/commentController.js';
import { verifyToken } from '../middlewares/auth.js';
import validateObjectId from '../middlewares/validateObjectId.js';

const router = express.Router({ mergeParams: true });

router.use(verifyToken);

router.get('/', getTaskComments);
router.post('/', createComment);
router.put('/:id', validateObjectId(), updateComment);
router.delete('/:id', validateObjectId(), deleteComment);

export default router;
