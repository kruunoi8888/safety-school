import express from "express";
import { getSettings, updateSettings } from "../controllers/settingsController.ts";
import { protect, authorize } from "../middleware/authMiddleware.ts";

const router = express.Router();

router.get("/", getSettings);

router.use(protect);
router.use(authorize("Admin Central"));

router.post("/", updateSettings);
router.put("/", updateSettings);

export default router;
