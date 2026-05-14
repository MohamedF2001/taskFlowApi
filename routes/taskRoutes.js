import express from 'express';
import { createTask, getTasks, getTaskById, updateTask, deleteTask, uploadAttachment, deleteAttachment } from '../controllers/taskController.js';
import { verifyToken, verifyManager } from '../middlewares/auth.js';
import upload from '../middlewares/upload.js';
import validateObjectId from '../middlewares/validateObjectId.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', getTasks);
router.post('/', createTask);
router.get('/:id', validateObjectId(), getTaskById);
router.put('/:id', validateObjectId(), upload.single('coverImage'), updateTask);
router.delete('/:id', validateObjectId(), verifyManager, deleteTask);
router.post('/:id/attachments', validateObjectId(), upload.single('file'), uploadAttachment);
router.delete('/:id/attachments/:attachmentId', validateObjectId(), deleteAttachment);

export default router;
