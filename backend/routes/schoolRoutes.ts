import express from 'express';
import { getSchools, createSchool, updateSchool, deleteSchool } from '../controllers/schoolController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.get('/', getSchools);
router.post('/', protect, authorize('Admin Central', 'Regional Office'), createSchool);
router.put('/:id', protect, authorize('Admin Central', 'Regional Office', 'School Staff'), updateSchool);
router.delete('/:id', protect, authorize('Admin Central'), deleteSchool);

export default router;
