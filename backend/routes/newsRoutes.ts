import express from 'express';
import { getNews, getNewsById, createNews, updateNews, deleteNews, incrementNewsViews } from '../controllers/newsController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.get('/', getNews);
router.get('/:id', getNewsById);
router.post('/:id/view', incrementNewsViews);
router.post('/', protect, authorize('Admin Central', 'Regional Office'), createNews);
router.put('/:id', protect, authorize('Admin Central', 'Regional Office'), updateNews);
router.delete('/:id', protect, authorize('Admin Central'), deleteNews);

export default router;
