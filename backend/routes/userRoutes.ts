import express from 'express';
import { getUsers, createUser, updateUser, deleteUser } from '../controllers/userController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.use(protect);
router.use(authorize('Admin Central'));

router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;
