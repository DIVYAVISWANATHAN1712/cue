import { getDashboard } from "../services/dashboardService.js";

export const dashboard = async (req, res) => {
  const data = await getDashboard(req.auth.userId);
  res.status(200).json({ success: true, data });
};
