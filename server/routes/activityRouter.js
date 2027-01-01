import express from "express";
import { listActivity, recordView } from "../controllers/activityController.js";
import { isAuthenticated, isAuthorized } from "../middlewares/authMiddleware.js";
import { viewLimit } from "../middlewares/rateLimit.js";

const router = express.Router();

// Open to visitors: the home and login pages are logged too
router.post("/view", viewLimit, recordView);
router.get("/", isAuthenticated, isAuthorized("admin"), listActivity);

export default router;
