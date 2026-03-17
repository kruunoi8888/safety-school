import express from "express";
import { sendLineNotify, sendEmailNotify, syncToGoogleSheets } from "../controllers/notificationController.ts";
import { protect, authorize } from "../middleware/authMiddleware.ts";

const router = express.Router();

// All notification routes are protected and restricted to Admin Central
router.use(protect);
router.use(authorize("Admin Central"));

router.post("/line", sendLineNotify);
router.post("/email", sendEmailNotify);
router.post("/google-sheets", syncToGoogleSheets);

// Test routes (using the same controllers but frontend might expect specific paths)
router.post("/test-line", sendLineNotify);
router.post("/test-email", sendEmailNotify);

export default router;
