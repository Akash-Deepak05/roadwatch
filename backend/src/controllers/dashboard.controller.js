const dashboardService = require('../services/dashboard.service');
const { sendSuccess }  = require('../utils/ApiResponse');

const getStatistics = async (req, res, next) => {
  try {
    const [stats, criticalCount] = await Promise.all([
      dashboardService.getDashboardStatistics(),
      dashboardService.getCriticalCount(),
    ]);
    stats.incidents.critical = criticalCount;
    sendSuccess(res, 200, stats, 'Dashboard statistics retrieved');
  } catch (err) { next(err); }
};

module.exports = { getStatistics };
