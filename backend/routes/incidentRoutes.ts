import express from 'express';
import { getIncidents, createIncident, updateIncidentStatus, deleteIncident, updateIncident } from '../controllers/incidentController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.get('/', getIncidents);
router.post('/', createIncident); // Public can report
router.put('/:id/status', protect, authorize('Admin Central', 'Regional Office', 'School Staff'), updateIncidentStatus);
router.put('/:id', protect, authorize('Admin Central', 'Regional Office', 'School Staff'), updateIncident);
router.delete('/:id', protect, authorize('Admin Central', 'School Staff'), deleteIncident);

export default router;
