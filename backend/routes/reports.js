const express = require('express');
const router = express.Router();
const {
  getDashboardSummary,
  getDashboardStats,
  getSalesReport,
  getExpenseReport,
  getVendorReport,
  getInventoryReport,
  getOrderReport,
  getPaymentReport,
  getDeliveryReport,
  getMilkProductionReport,
  getProfitLossReport,
  getFinancialReport,
  getBranchReport,
  getSalaryReport,
  getAttendanceReport,
  getEmployeeReport,
} = require('../controllers/reportController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');
const { cacheResponse } = require('../middleware/responseCache');

/**
 * Report Routes
 * Dashboard is accessible to all authenticated users
 * Detailed reports are available to owner and manager roles.
 * Managers receive branch-scoped data from the report controller.
 */
router.use(protect);

// Dashboard — all roles
router.get('/dashboard/summary', cacheResponse({ ttlSeconds: 15 }), getDashboardSummary);
router.get('/dashboard', cacheResponse({ ttlSeconds: 20 }), getDashboardStats);

// Detailed reports — owner and manager
router.get('/sales', authorize('owner', 'manager'), getSalesReport);
router.get('/expenses', authorize('owner', 'manager'), getExpenseReport);
router.get('/vendors', authorize('owner', 'manager'), getVendorReport);
router.get('/inventory', authorize('owner', 'manager'), getInventoryReport);
router.get('/orders', authorize('owner', 'manager'), getOrderReport);
router.get('/payments', authorize('owner', 'manager'), getPaymentReport);
router.get('/deliveries', authorize('owner', 'manager'), getDeliveryReport);
router.get('/milk-production', authorize('owner', 'manager'), getMilkProductionReport);
router.get('/profit-loss', authorize('owner', 'manager'), getProfitLossReport);
router.get('/financial', authorize('owner', 'manager'), getFinancialReport);
router.get('/branches', authorize('owner', 'manager'), cacheResponse({ ttlSeconds: 20 }), getBranchReport);
router.get('/salaries', authorize('owner', 'manager'), getSalaryReport);
router.get('/attendance', authorize('owner', 'manager'), getAttendanceReport);
router.get('/employees', authorize('owner', 'manager'), getEmployeeReport);

module.exports = router;
