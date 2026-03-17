import express from 'express';
import { getDocuments, createDocument, updateDocument, deleteDocument } from '../controllers/documentController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.get('/', getDocuments);
router.post('/', protect, authorize('Admin Central', 'Regional Office'), createDocument);
router.put('/:id', protect, authorize('Admin Central', 'Regional Office'), updateDocument);
router.delete('/:id', protect, authorize('Admin Central'), deleteDocument);

export default router;
