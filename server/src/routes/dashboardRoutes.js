import { Router } from "express";
import { dashboard } from "../controllers/dashboardController.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();
router.use(authenticate);
router.get("/", dashboard);

export default router;
