import express from "express";
import { getAiStatus, getBookRecommendations } from "../controllers/aiController.js";
import { isAuthenticated } from "../middlewares/authMiddleware.js";
import { aiDailyLimit, aiLimit } from "../middlewares/rateLimit.js";

const router = express.Router();
router.get("/status", isAuthenticated, getAiStatus);
router.post("/recommend", isAuthenticated, aiLimit, aiDailyLimit, getBookRecommendations);
export default router;
