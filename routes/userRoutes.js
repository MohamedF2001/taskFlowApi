import express from 'express';
import { getAllUsers, getUserById, updateUser, deleteUser } from '../controllers/userController.js';
import { verifyToken, verifyAdmin } from '../middlewares/auth.js';
import validateObjectId from '../middlewares/validateObjectId.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', verifyAdmin, getAllUsers);
router.get('/:id', validateObjectId(), getUserById);
router.put('/:id', validateObjectId(), verifyAdmin, updateUser);
router.delete('/:id', validateObjectId(), verifyAdmin, deleteUser);

export default router;
