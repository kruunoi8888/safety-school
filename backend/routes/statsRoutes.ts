import express from 'express';
import { getStats } from '../controllers/statsController.ts';

const router = express.Router();

router.get('/', getStats);

export default router;
