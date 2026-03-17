import express from 'express';
import { login, getMe } from '../controllers/authController.ts';
import { protect } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.post('/login', login);
router.get('/me', protect, getMe);

export default router;
