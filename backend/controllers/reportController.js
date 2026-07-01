const Animal = require('../models/Animal');
const Order = require('../models/Order');
const Expense = require('../models/Expense');
const Inventory = require('../models/Inventory');
const InventoryMovement = require('../models/InventoryMovement');
const MilkRecord = require('../models/MilkRecord');
const Vendor = require('../models/Vendor');
const Transaction = require('../models/Transaction');
const Salary = require('../models/Salary');
const SalaryAdvance = require('../models/SalaryAdvance');
const Attendance = require('../models/Attendance');
const Branch = require('../models/Branch');
const Product = require('../models/Product');
const Employee = require('../models/Employee');
const Delivery = require('../models/Delivery');
const Payment = require('../models/Payment');
const HealthRecord = require('../models/HealthRecord');
const Vaccination = require('../models/Vaccination');
const ContactMessage = require('../models/ContactMessage');
const WebsiteContent = require('../models/WebsiteContent');
const User = require('../models/User');
const { getScopedBranchQuery, getUserBranchId } = require('../utils/accessScope');
const { attachLatestMilkProduction } = require('../utils/milkProduction');

const activeFemaleAnimalStages = [
  {
    $lookup: {
      from: 'animals',
      localField: 'animalId',
      foreignField: '_id',
      as: 'animal',
    },
  },
  { $unwind: '$animal' },
  {
    $match: {
      'animal.gender': 'Female',
      'animal.status': 'active',
    },
  },
];

const receiptUploadedQuery = {
  $or: [
    { 'receipt.secureUrl': { $exists: true, $ne: '' } },
    { 'receipt.dataUrl': { $exists: true, $ne: '' } },
    { 'receipt.uploadedAt': { $exists: true } },
  ],
};

const bankTransfersNeedingReviewQuery = {
  method: 'bank_transfer',
  status: 'pending',
  ...receiptUploadedQuery,
};

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const salaryMonthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const salaryMonthIndex = new Map(salaryMonthNames.map((month, index) => [month, index + 1]));

const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const endOfMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
const startOfYear = (date) => new Date(date.getFullYear(), 0, 1);
const endOfYear = (date) => new Date(date.getFullYear(), 11, 31, 23, 59, 59, 999);
const addMonths = (date, months) => new Date(date.getFullYear(), date.getMonth() + months, 1);
const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
const businessTimeZone = process.env.BUSINESS_TIME_ZONE || 'Asia/Karachi';

const getBusinessDateOnlyRange = (date, daysBack = 0) => {
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: businessTimeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
  } catch {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
  }

  const values = Object.fromEntries(
    parts
      .filter((part) => ['year', 'month', 'day'].includes(part.type))
      .map((part) => [part.type, Number(part.value)])
  );
  const currentDateOnly = new Date(Date.UTC(values.year, values.month - 1, values.day));
  const start = new Date(currentDateOnly.getTime() - (daysBack * 24 * 60 * 60 * 1000));
  const end = new Date(currentDateOnly.getTime() + (24 * 60 * 60 * 1000) - 1);

  return { start, end };
};
const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const monthLabel = (key) => {
  const [year, month] = key.split('-');
  return `${monthNames[Number(month) - 1]} ${year}`;
};

const getPeriodRange = (query = {}) => {
  const now = new Date();
  const period = query.period || 'this_year';

  if (query.from || query.to) {
    const start = query.from ? new Date(query.from) : startOfYear(now);
    const end = query.to ? new Date(query.to) : now;
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    return {
      period: 'custom',
      label: 'Custom Range',
      start,
      end,
      isFuture: start > now,
    };
  }

  const ranges = {
    this_month: {
      label: 'This Month',
      start: startOfMonth(now),
      end: now,
    },
    last_month: {
      label: 'Last Month',
      start: startOfMonth(addMonths(now, -1)),
      end: endOfMonth(addMonths(now, -1)),
    },
    last_10_days: {
      label: 'Last 10 Days',
      ...getBusinessDateOnlyRange(now, 9),
    },
    next_month: {
      label: 'Next Month Forecast',
      start: startOfMonth(addMonths(now, 1)),
      end: endOfMonth(addMonths(now, 1)),
      isFuture: true,
    },
    this_year: {
      label: 'This Year',
      start: startOfYear(now),
      end: now,
    },
    last_year: {
      label: 'Last Year',
      start: startOfYear(new Date(now.getFullYear() - 1, 0, 1)),
      end: endOfYear(new Date(now.getFullYear() - 1, 0, 1)),
    },
    next_year: {
      label: 'Next Year Forecast',
      start: startOfYear(new Date(now.getFullYear() + 1, 0, 1)),
      end: endOfYear(new Date(now.getFullYear() + 1, 0, 1)),
      isFuture: true,
    },
  };

  return { period, ...(ranges[period] || ranges.this_year), isFuture: Boolean(ranges[period]?.isFuture) };
};

const getDateMatch = (field, range) => ({
  [field]: {
    $gte: range.start,
    $lte: range.end,
  },
});

const getMonthKeysInRange = (range) => {
  const keys = [];
  let cursor = startOfMonth(range.start);
  const end = startOfMonth(range.end);

  while (cursor <= end) {
    keys.push(monthKey(cursor));
    cursor = addMonths(cursor, 1);
  }

  return keys;
};

const emptyMonthlyRow = (key, forecast = false) => ({
  key,
  month: `${monthLabel(key)}${forecast ? ' Forecast' : ''}`,
  sales: 0,
  received: 0,
  due: 0,
  expenses: 0,
  expensePaid: 0,
  expenseDue: 0,
  profit: 0,
  cashResult: 0,
  orders: 0,
  animalSales: 0,
  forecast,
});

const roundMoney = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
const roundPercent = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 10) / 10;
const titleCase = (value = '') => String(value || 'other')
  .replace(/_/g, ' ')
  .replace(/\b\w/g, (char) => char.toUpperCase());

const countFromRows = (rows = [], key) => rows.find((row) => row._id === key)?.count || 0;

const formatDistributionRows = (rows = [], order = [], colors = []) => {
  const rowMap = new Map(rows.map((row) => [row._id || 'other', row]));
  const keys = order.length ? order : rows.map((row) => row._id || 'other');

  return keys.map((key, index) => {
    const row = rowMap.get(key) || {};
    const amount = row.amount ?? row.value ?? row.stockValue ?? 0;

    return {
      key,
      status: key,
      label: titleCase(key),
      count: row.count || row.items || 0,
      amount: roundMoney(amount),
      value: roundMoney(amount),
      share: row.share || 0,
      color: colors[index % colors.length],
    };
  }).filter((row) => order.length || row.count || row.value);
};

const summarizeRows = (rows, fields) => fields.reduce((acc, field) => {
  acc[field] = roundMoney(rows.reduce((sum, row) => sum + Number(row[field] || 0), 0));
  return acc;
}, {});

const getSalaryMonthKeysInRange = (range) => getMonthKeysInRange(range).map((key) => {
  const [year, month] = key.split('-');
  return {
    key,
    year: Number(year),
    month: salaryMonthNames[Number(month) - 1],
  };
});

const getSalaryMatchForRange = (range) => ({
  $or: getSalaryMonthKeysInRange(range).map(({ year, month }) => ({ year, month })),
});

const buildSalesRows = async (range, branchQuery = {}) => {
  const orderRows = await Order.aggregate([
    { $match: { status: 'delivered', ...branchQuery, ...getDateMatch('date', range) } },
    {
      $lookup: {
        from: 'payments',
        localField: '_id',
        foreignField: 'order',
        as: 'payments',
      },
    },
    {
      $addFields: {
        completedPaymentAmount: {
          $sum: {
            $map: {
              input: {
                $filter: {
                  input: '$payments',
                  as: 'payment',
                  cond: { $eq: ['$$payment.status', 'completed'] },
                },
              },
              as: 'payment',
              in: '$$payment.amount',
            },
          },
        },
      },
    },
    {
      $project: {
        key: { $dateToString: { format: '%Y-%m', date: '$date' } },
        sales: '$total',
        received: '$completedPaymentAmount',
        due: {
          $cond: [
            { $gt: [{ $subtract: ['$total', '$completedPaymentAmount'] }, 0] },
            { $subtract: ['$total', '$completedPaymentAmount'] },
            0,
          ],
        },
      },
    },
    {
      $group: {
        _id: '$key',
        sales: { $sum: '$sales' },
        received: { $sum: '$received' },
        due: { $sum: '$due' },
        orders: { $sum: 1 },
      },
    },
  ]);

  const animalRows = await Transaction.aggregate([
    { $match: { type: 'sale', ...branchQuery, ...getDateMatch('date', range) } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
        sales: { $sum: '$price' },
        received: { $sum: { $ifNull: ['$amountPaid', 0] } },
        due: { $sum: { $ifNull: ['$balanceDue', 0] } },
        animalSales: { $sum: 1 },
      },
    },
  ]);

  const rowsByMonth = new Map(getMonthKeysInRange(range).map((key) => [key, emptyMonthlyRow(key)]));

  orderRows.forEach((row) => {
    const current = rowsByMonth.get(row._id) || emptyMonthlyRow(row._id);
    current.sales += row.sales || 0;
    current.received += row.received || 0;
    current.due += row.due || 0;
    current.orders += row.orders || 0;
    rowsByMonth.set(row._id, current);
  });

  animalRows.forEach((row) => {
    const current = rowsByMonth.get(row._id) || emptyMonthlyRow(row._id);
    current.sales += row.sales || 0;
    current.received += row.received || 0;
    current.due += row.due || 0;
    current.animalSales += row.animalSales || 0;
    rowsByMonth.set(row._id, current);
  });

  return Array.from(rowsByMonth.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((row) => ({
      ...row,
      sales: roundMoney(row.sales),
      received: roundMoney(row.received),
      due: roundMoney(row.due),
    }));
};

const buildSalesForecastRows = async (range, branchQuery = {}) => {
  const baseRange = {
    start: startOfMonth(addMonths(range.start, -6)),
    end: addDays(startOfMonth(range.start), -1),
  };
  const baseRows = await buildSalesRows(baseRange, branchQuery);
  const divisor = Math.max(baseRows.length, 1);
  const averages = summarizeRows(baseRows, ['sales', 'received', 'due', 'orders', 'animalSales']);
  const targetKeys = getMonthKeysInRange(range);

  return targetKeys.map((key) => ({
    ...emptyMonthlyRow(key, true),
    sales: roundMoney(averages.sales / divisor),
    received: roundMoney(averages.received / divisor),
    due: roundMoney(averages.due / divisor),
    orders: Math.round((averages.orders || 0) / divisor),
    animalSales: Math.round((averages.animalSales || 0) / divisor),
  }));
};

const buildExpenseRows = async (range, branchQuery = {}) => {
  const expenseRows = await Expense.aggregate([
    { $match: { ...branchQuery, ...getDateMatch('date', range) } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
        expenses: { $sum: '$amount' },
        expensePaid: { $sum: { $ifNull: ['$amountPaid', 0] } },
        expenseDue: { $sum: { $ifNull: ['$balanceDue', 0] } },
      },
    },
  ]);

  const rowsByMonth = new Map(getMonthKeysInRange(range).map((key) => [key, emptyMonthlyRow(key)]));
  expenseRows.forEach((row) => {
    const current = rowsByMonth.get(row._id) || emptyMonthlyRow(row._id);
    current.expenses += row.expenses || 0;
    current.expensePaid += row.expensePaid || 0;
    current.expenseDue += row.expenseDue || 0;
    rowsByMonth.set(row._id, current);
  });

  return Array.from(rowsByMonth.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((row) => ({
      ...row,
      expenses: roundMoney(row.expenses),
      expensePaid: roundMoney(row.expensePaid),
      expenseDue: roundMoney(row.expenseDue),
    }));
};

const buildExpenseForecastRows = async (range, branchQuery = {}) => {
  const baseRange = {
    start: startOfMonth(addMonths(range.start, -6)),
    end: addDays(startOfMonth(range.start), -1),
  };
  const baseRows = await buildExpenseRows(baseRange, branchQuery);
  const divisor = Math.max(baseRows.length, 1);
  const averages = summarizeRows(baseRows, ['expenses', 'expensePaid', 'expenseDue']);

  return getMonthKeysInRange(range).map((key) => ({
    ...emptyMonthlyRow(key, true),
    expenses: roundMoney(averages.expenses / divisor),
    expensePaid: roundMoney(averages.expensePaid / divisor),
    expenseDue: roundMoney(averages.expenseDue / divisor),
  }));
};

const mergeFinancialRows = (salesRows, expenseRows) => {
  const rowMap = new Map();
  [...salesRows, ...expenseRows].forEach((row) => {
    const current = rowMap.get(row.key) || emptyMonthlyRow(row.key, row.forecast);
    current.sales += row.sales || 0;
    current.received += row.received || 0;
    current.due += row.due || 0;
    current.expenses += row.expenses || 0;
    current.expensePaid += row.expensePaid || 0;
    current.expenseDue += row.expenseDue || 0;
    current.orders += row.orders || 0;
    current.animalSales += row.animalSales || 0;
    current.forecast = current.forecast || row.forecast;
    rowMap.set(row.key, current);
  });

  return Array.from(rowMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((row) => ({
      ...row,
      month: `${monthLabel(row.key)}${row.forecast ? ' Forecast' : ''}`,
      profit: roundMoney((row.sales || 0) - (row.expenses || 0)),
      cashResult: roundMoney((row.received || 0) - (row.expensePaid || 0)),
      sales: roundMoney(row.sales),
      received: roundMoney(row.received),
      due: roundMoney(row.due),
      expenses: roundMoney(row.expenses),
      expensePaid: roundMoney(row.expensePaid),
      expenseDue: roundMoney(row.expenseDue),
    }));
};

/**
 * Lightweight dashboard summary used to paint the first row of cards quickly.
 * The detailed dashboard continues loading afterward in its existing sequence.
 */
const getDashboardSummary = async (req, res, next) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    const lastFourteenDays = addDays(todayStart, -13);
    const userBranchId = req.user?.branch?._id || req.user?.branch;
    const isManagerScoped = req.user?.role === 'manager';
    const scopedQuery = isManagerScoped
      ? (userBranchId ? { branch: userBranchId } : { _id: null })
      : {};
    const milkBranchStage = isManagerScoped && userBranchId
      ? [{ $match: { 'animal.branch': userBranchId } }]
      : [];

    const [
      animalRows,
      orderRows,
      expenseRows,
      animalSaleRows,
      milkRows,
      paymentRows,
      pendingBankTransfers,
      inventoryRows,
      activeDeliveries,
      attendanceRows,
      salaryRows,
      userRows,
    ] = await Promise.all([
      Animal.aggregate([
        { $match: scopedQuery },
        {
          $group: {
            _id: null,
            totalAnimals: { $sum: 1 },
            activeAnimals: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
            healthyAnimals: { $sum: { $cond: [{ $eq: ['$healthStatus', 'healthy'] }, 1, 0] } },
            sickAnimals: { $sum: { $cond: [{ $eq: ['$healthStatus', 'sick'] }, 1, 0] } },
            criticalAnimals: { $sum: { $cond: [{ $eq: ['$healthStatus', 'critical'] }, 1, 0] } },
          },
        },
      ]),
      Order.aggregate([
        { $match: scopedQuery },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            pendingOrders: {
              $sum: { $cond: [{ $in: ['$status', ['pending', 'confirmed', 'processing', 'shipped']] }, 1, 0] },
            },
            deliveredOrders: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
            deliveredRevenue: {
              $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, { $ifNull: ['$total', 0] }, 0] },
            },
          },
        },
      ]),
      Expense.aggregate([
        { $match: scopedQuery },
        {
          $group: {
            _id: null,
            totalExpenses: { $sum: { $ifNull: ['$amount', 0] } },
            unpaidExpenseTotal: {
              $sum: {
                $cond: [
                  { $ne: ['$paymentStatus', 'paid'] },
                  { $ifNull: ['$balanceDue', '$amount'] },
                  0,
                ],
              },
            },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: { type: 'sale', ...scopedQuery } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$price', 0] } } } },
      ]),
      MilkRecord.aggregate([
        { $match: { date: { $gte: lastFourteenDays, $lte: todayEnd } } },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $facet: {
            today: [
              { $match: { date: { $gte: todayStart, $lte: todayEnd } } },
              { $group: { _id: null, total: { $sum: '$quantity' } } },
            ],
            period: [
              { $group: { _id: null, total: { $sum: '$quantity' }, records: { $sum: 1 } } },
            ],
          },
        },
      ]),
      Payment.aggregate([
        { $match: scopedQuery },
        {
          $group: {
            _id: null,
            pendingAmount: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, { $ifNull: ['$amount', 0] }, 0] },
            },
          },
        },
      ]),
      Payment.countDocuments({ ...bankTransfersNeedingReviewQuery, ...scopedQuery }),
      Inventory.aggregate([
        { $match: scopedQuery },
        {
          $group: {
            _id: null,
            totalItems: { $sum: 1 },
            stockValue: {
              $sum: { $multiply: [{ $ifNull: ['$quantity', 0] }, { $ifNull: ['$price', 0] }] },
            },
            lowStockItems: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$minStock', 0] }, { $lte: ['$quantity', '$minStock'] }] },
                  1,
                  0,
                ],
              },
            },
            outOfStockItems: { $sum: { $cond: [{ $lte: ['$quantity', 0] }, 1, 0] } },
          },
        },
      ]),
      Delivery.countDocuments({
        ...scopedQuery,
        status: { $in: ['pending', 'assigned', 'picked_up', 'dispatched', 'in_transit'] },
      }),
      Attendance.aggregate([
        { $match: { ...scopedQuery, date: { $gte: todayStart, $lte: todayEnd } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Salary.aggregate([
        { $match: { ...scopedQuery, status: { $ne: 'paid' } } },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            totalDue: { $sum: { $ifNull: ['$balanceDue', '$amount'] } },
          },
        },
      ]),
      req.user?.role === 'owner'
        ? User.aggregate([
            {
              $group: {
                _id: null,
                totalUsers: { $sum: 1 },
                activeUsers: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
                inactiveUsers: { $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] } },
              },
            },
          ])
        : Promise.resolve([]),
    ]);

    const animalSummary = animalRows[0] || {};
    const orderSummary = orderRows[0] || {};
    const expenseSummary = expenseRows[0] || {};
    const milkSummary = milkRows[0] || {};
    const milkPeriod = milkSummary.period?.[0] || {};
    const paymentSummary = paymentRows[0] || {};
    const inventorySummary = inventoryRows[0] || {};
    const salarySummary = salaryRows[0] || {};
    const userSummary = userRows[0] || null;
    const attendanceSummary = attendanceRows.reduce((acc, row) => {
      acc[row._id || 'present'] = row.count || 0;
      return acc;
    }, { present: 0, absent: 0, leave: 0 });

    const totalRevenue = (orderSummary.deliveredRevenue || 0) + (animalSaleRows[0]?.total || 0);
    const totalExpenses = expenseSummary.totalExpenses || 0;

    res.json({
      generatedAt: new Date(),
      scope: {
        role: req.user?.role || 'user',
        branch: userBranchId || null,
      },
      modules: {
        finance: {
          summary: {
            totalRevenue: roundMoney(totalRevenue),
            totalExpenses: roundMoney(totalExpenses),
            netProfit: roundMoney(totalRevenue - totalExpenses),
            unpaidExpenseTotal: roundMoney(expenseSummary.unpaidExpenseTotal || 0),
          },
        },
        animals: { summary: animalSummary },
        milk: {
          summary: {
            todayMilk: roundMoney(milkSummary.today?.[0]?.total || 0),
            averageDailyMilk: roundMoney((milkPeriod.total || 0) / 14),
            recordCount: milkPeriod.records || 0,
          },
        },
        orders: {
          summary: {
            totalOrders: orderSummary.totalOrders || 0,
            pendingOrders: orderSummary.pendingOrders || 0,
            deliveredOrders: orderSummary.deliveredOrders || 0,
          },
        },
        payments: {
          summary: {
            pendingAmount: roundMoney(paymentSummary.pendingAmount || 0),
            pendingBankTransfers,
          },
        },
        deliveries: { summary: { activeDeliveries } },
        inventory: { summary: inventorySummary },
        team: {
          summary: {
            todayPresent: attendanceSummary.present || 0,
            todayAbsent: attendanceSummary.absent || 0,
            todayLeave: attendanceSummary.leave || 0,
            pendingSalaries: salarySummary.count || 0,
            salaryDue: roundMoney(salarySummary.totalDue || 0),
          },
        },
        users: userSummary ? { summary: userSummary } : undefined,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/reports/dashboard
 * @access  Owner, Manager, Customer
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    const nextThirtyDays = addDays(todayStart, 30);
    const userBranchId = req.user?.branch?._id || req.user?.branch;
    const isManagerScoped = req.user?.role === 'manager';
    const scopedQuery = isManagerScoped
      ? (userBranchId ? { branch: userBranchId } : { _id: null })
      : {};
    const milkBranchStage = isManagerScoped && userBranchId
      ? [{ $match: { 'animal.branch': userBranchId } }]
      : [];
    const lastFourteenDays = addDays(todayStart, -13);
    const dashboardRange = {
      period: 'dashboard_last_6_months',
      label: 'Last 6 Months',
      start: startOfMonth(addMonths(todayStart, -5)),
      end: todayEnd,
      isFuture: false,
    };
    const productScopedQuery = isManagerScoped
      ? (userBranchId ? { $or: [{ branch: userBranchId }, { branch: { $exists: false } }, { branch: null }] } : { _id: null })
      : {};
    const [
      totalAnimals,
      totalOrders,
      pendingOrders,
      activeVendors,
      lowStockItems,
      lowStockRows,
      totalExpensesResult,
      totalRevenueResult,
      animalSalesResult,
      todayMilkResult,
      pendingBankTransfers,
      pendingCodPayments,
      failedOrRefundedPayments,
      productRevenueSplit,
      recentOrders,
      recentPayments,
      recentDeliveries,
      dashboardAnimals,
      sickAnimalCount,
      recentAnimals,
      recentHealthRecords,
      upcomingVaccinations,
      recentMilkRecords,
      recentInventoryMovements,
      recentExpenses,
      todayAttendanceRows,
      recentAttendance,
      pendingSalaries,
      openSalaryAdvances,
      unreadInquiries,
      recentInquiries,
      draftContentRows,
      recentContentUpdates,
    ] = await Promise.all([
      Animal.countDocuments({ status: 'active', ...scopedQuery }),
      Order.countDocuments(scopedQuery),
      Order.countDocuments({ status: 'pending', ...scopedQuery }),
      Vendor.countDocuments({ status: 'active' }),
      Inventory.countDocuments({ ...scopedQuery, minStock: { $gt: 0 }, $expr: { $lte: ['$quantity', '$minStock'] } }),
      Inventory.find({ ...scopedQuery, minStock: { $gt: 0 }, $expr: { $lte: ['$quantity', '$minStock'] } })
        .select('name category quantity unit minStock reorderQuantity')
        .sort({ quantity: 1 })
        .limit(8),
      Expense.aggregate([
        { $match: scopedQuery },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Order.aggregate([
        { $match: { status: 'delivered', ...scopedQuery } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Transaction.aggregate([
        { $match: { type: 'sale', ...scopedQuery } },
        { $group: { _id: null, total: { $sum: '$price' } } },
      ]),
      MilkRecord.aggregate([
        {
          $match: {
            date: {
              $gte: new Date(new Date().setHours(0, 0, 0, 0)),
              $lt: new Date(new Date().setHours(23, 59, 59, 999)),
            },
          },
        },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        { $group: { _id: null, total: { $sum: '$quantity' } } },
      ]),
      Payment.countDocuments({ ...bankTransfersNeedingReviewQuery, ...scopedQuery }),
      Payment.countDocuments({ method: 'cod', status: 'pending', ...scopedQuery }),
      Payment.countDocuments({ status: { $in: ['failed', 'refunded'] }, ...scopedQuery }),
      Order.aggregate([
        { $match: { status: 'delivered', ...scopedQuery } },
        { $unwind: '$items' },
        {
          $lookup: {
            from: 'products',
            localField: 'items.productId',
            foreignField: '_id',
            as: 'productDetails',
          },
        },
        { $unwind: { path: '$productDetails', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$productDetails.category', 'other'] },
            value: { $sum: { $multiply: ['$items.price', '$items.qty'] } },
            quantity: { $sum: '$items.qty' },
            orders: { $addToSet: '$_id' },
          },
        },
        {
          $project: {
            _id: 0,
            category: '$_id',
            name: '$_id',
            value: { $round: ['$value', 2] },
            quantity: 1,
            orders: { $size: '$orders' },
          },
        },
        { $sort: { value: -1 } },
        { $limit: 8 },
      ]),
      Order.find(scopedQuery)
        .select('customer total status paymentMethod paymentStatus date branch')
        .populate('branch', 'name location')
        .sort({ date: -1 })
        .limit(8),
      Payment.find(scopedQuery)
        .select('order amount method status transactionRef receipt paymentDate verifiedAt')
        .populate('order', 'customer status total')
        .sort({ paymentDate: -1 })
        .limit(8),
      Delivery.find(scopedQuery)
        .select('order status riderName riderPhone vehicleNumber estimatedDelivery deliveredAt failedReason createdAt')
        .populate('order', 'customer status total paymentStatus')
        .sort({ createdAt: -1 })
        .limit(8),
      Animal.find(scopedQuery)
        .select('tag name breed gender milkProduction healthStatus status branch createdAt')
        .populate('branch', 'name location')
        .sort({ updatedAt: -1, createdAt: -1 })
        .limit(10),
      Animal.countDocuments({ status: 'active', healthStatus: { $in: ['sick', 'critical'] }, ...scopedQuery }),
      Animal.find(scopedQuery)
        .select('tag name breed gender healthStatus status branch createdAt')
        .populate('branch', 'name location')
        .sort({ createdAt: -1 })
        .limit(6),
      HealthRecord.aggregate([
        {
          $lookup: {
            from: 'animals',
            localField: 'animal',
            foreignField: '_id',
            as: 'animalDetails',
          },
        },
        { $unwind: { path: '$animalDetails', preserveNullAndEmptyArrays: true } },
        ...(isManagerScoped && userBranchId ? [{ $match: { 'animalDetails.branch': userBranchId } }] : []),
        { $sort: { date: -1, createdAt: -1 } },
        { $limit: 6 },
        {
          $project: {
            _id: 1,
            date: 1,
            condition: 1,
            treatment: 1,
            veterinarian: 1,
            doctorName: 1,
            treatmentCost: 1,
            animalName: '$animalDetails.name',
            animalTag: '$animalDetails.tag',
          },
        },
      ]),
      Vaccination.aggregate([
        {
          $match: {
            nextDueDate: { $gte: todayStart, $lte: nextThirtyDays },
          },
        },
        {
          $lookup: {
            from: 'animals',
            localField: 'animal',
            foreignField: '_id',
            as: 'animalDetails',
          },
        },
        { $unwind: { path: '$animalDetails', preserveNullAndEmptyArrays: true } },
        { $match: { 'animalDetails.status': 'active' } },
        ...(isManagerScoped && userBranchId ? [{ $match: { 'animalDetails.branch': userBranchId } }] : []),
        { $sort: { nextDueDate: 1 } },
        { $limit: 6 },
        {
          $project: {
            _id: 1,
            vaccineName: 1,
            nextDueDate: 1,
            veterinarian: 1,
            doctorName: 1,
            animalName: '$animalDetails.name',
            animalTag: '$animalDetails.tag',
          },
        },
      ]),
      MilkRecord.aggregate([
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        { $sort: { date: -1, createdAt: -1 } },
        { $limit: 6 },
        {
          $project: {
            _id: 1,
            date: 1,
            quantity: 1,
            shift: 1,
            quality: 1,
            animalName: '$animal.name',
            animalTag: '$animal.tag',
          },
        },
      ]),
      InventoryMovement.find(scopedQuery)
        .select('inventory type quantity unit vendor vendorName totalCost paymentStatus balanceDue date branch')
        .populate('inventory', 'name category')
        .populate('vendor', 'name')
        .sort({ date: -1, createdAt: -1 })
        .limit(8),
      Expense.find(scopedQuery)
        .select('title category amount amountPaid balanceDue paymentStatus paidTo vendor date source')
        .populate('vendor', 'name')
        .sort({ date: -1, createdAt: -1 })
        .limit(8),
      Attendance.aggregate([
        { $match: { ...scopedQuery, date: { $gte: todayStart, $lte: todayEnd } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Attendance.find(scopedQuery)
        .select('employee employeeName date checkIn checkOut status branch')
        .populate('employee', 'name position department')
        .sort({ date: -1, createdAt: -1 })
        .limit(6),
      Salary.find({ status: { $ne: 'paid' }, ...scopedQuery })
        .select('employee employeeName month year netPayable amountPaid balanceDue status')
        .populate('employee', 'name position department')
        .sort({ year: -1, updatedAt: -1 })
        .limit(6),
      SalaryAdvance.find({ status: { $in: ['open', 'partial'] }, remainingAmount: { $gt: 0 }, ...scopedQuery })
        .select('employee employeeName amount appliedAmount remainingAmount date reason status')
        .populate('employee', 'name position department')
        .sort({ date: -1 })
        .limit(6),
      ContactMessage.countDocuments({ isRead: false }),
      ContactMessage.find()
        .select('name email subject status isRead replyEmailSent replyDeliveryStatus createdAt repliedAt')
        .sort({ createdAt: -1 })
        .limit(6),
      WebsiteContent.find({ status: 'draft' })
        .select('page status updatedAt publishedAt')
        .sort({ updatedAt: -1 })
        .limit(6),
      WebsiteContent.find()
        .select('page status updatedAt publishedAt')
        .sort({ updatedAt: -1 })
        .limit(6),
    ]);

    const [
      animalAnalyticsRows,
      animalFollowUpRows,
      overdueVaccinationRows,
      milkDailyRows,
      milkQualityRows,
      milkShiftRows,
      inventoryAnalyticsRows,
      orderAnalyticsRows,
      paymentAnalyticsRows,
      deliveryAnalyticsRows,
      expenseDueRows,
      employeeAnalyticsRows,
      salaryDueRows,
      productAnalyticsRows,
      userAnalyticsRows,
      dashboardSalesRows,
      dashboardExpenseRows,
    ] = await Promise.all([
      Animal.aggregate([
        { $match: scopedQuery },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalAnimals: { $sum: 1 },
                  activeAnimals: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
                  soldAnimals: { $sum: { $cond: [{ $eq: ['$status', 'sold'] }, 1, 0] } },
                  deceasedAnimals: { $sum: { $cond: [{ $eq: ['$status', 'deceased'] }, 1, 0] } },
                  femaleAnimals: { $sum: { $cond: [{ $eq: ['$gender', 'Female'] }, 1, 0] } },
                  maleAnimals: { $sum: { $cond: [{ $eq: ['$gender', 'Male'] }, 1, 0] } },
                  milkingEligibleAnimals: {
                    $sum: {
                      $cond: [
                        { $and: [{ $eq: ['$status', 'active'] }, { $eq: ['$gender', 'Female'] }] },
                        1,
                        0,
                      ],
                    },
                  },
                },
              },
            ],
            statusRows: [
              { $group: { _id: '$status', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            healthRows: [
              { $group: { _id: '$healthStatus', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            genderRows: [
              { $group: { _id: '$gender', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
          },
        },
      ]),
      HealthRecord.aggregate([
        { $match: { followUpDate: { $gte: todayStart, $lte: nextThirtyDays } } },
        {
          $lookup: {
            from: 'animals',
            localField: 'animal',
            foreignField: '_id',
            as: 'animalDetails',
          },
        },
        { $unwind: { path: '$animalDetails', preserveNullAndEmptyArrays: true } },
        { $match: { 'animalDetails.status': 'active' } },
        ...(isManagerScoped && userBranchId ? [{ $match: { 'animalDetails.branch': userBranchId } }] : []),
        { $count: 'count' },
      ]),
      Vaccination.aggregate([
        { $match: { nextDueDate: { $lt: todayStart } } },
        {
          $lookup: {
            from: 'animals',
            localField: 'animal',
            foreignField: '_id',
            as: 'animalDetails',
          },
        },
        { $unwind: { path: '$animalDetails', preserveNullAndEmptyArrays: true } },
        { $match: { 'animalDetails.status': 'active' } },
        ...(isManagerScoped && userBranchId ? [{ $match: { 'animalDetails.branch': userBranchId } }] : []),
        { $count: 'count' },
      ]),
      MilkRecord.aggregate([
        { $match: { date: { $gte: lastFourteenDays, $lte: todayEnd } } },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            liters: { $sum: '$quantity' },
            records: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      MilkRecord.aggregate([
        { $match: { date: { $gte: lastFourteenDays, $lte: todayEnd } } },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $group: {
            _id: '$quality',
            liters: { $sum: '$quantity' },
            records: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      MilkRecord.aggregate([
        { $match: { date: { $gte: lastFourteenDays, $lte: todayEnd } } },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $group: {
            _id: '$shift',
            liters: { $sum: '$quantity' },
            records: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Inventory.aggregate([
        { $match: scopedQuery },
        {
          $project: {
            category: { $ifNull: ['$category', 'other'] },
            quantity: { $ifNull: ['$quantity', 0] },
            price: { $ifNull: ['$price', 0] },
            stockValue: { $multiply: [{ $ifNull: ['$quantity', 0] }, { $ifNull: ['$price', 0] }] },
            stockStatus: {
              $switch: {
                branches: [
                  { case: { $lte: ['$quantity', 0] }, then: 'out_of_stock' },
                  {
                    case: {
                      $and: [
                        { $gt: ['$minStock', 0] },
                        { $lte: ['$quantity', { $divide: ['$minStock', 2] }] },
                      ],
                    },
                    then: 'critical',
                  },
                  {
                    case: {
                      $and: [
                        { $gt: ['$minStock', 0] },
                        { $lte: ['$quantity', '$minStock'] },
                      ],
                    },
                    then: 'low',
                  },
                ],
                default: 'in_stock',
              },
            },
          },
        },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalItems: { $sum: 1 },
                  stockValue: { $sum: '$stockValue' },
                  lowStockItems: { $sum: { $cond: [{ $in: ['$stockStatus', ['low', 'critical', 'out_of_stock']] }, 1, 0] } },
                  criticalStockItems: { $sum: { $cond: [{ $eq: ['$stockStatus', 'critical'] }, 1, 0] } },
                  outOfStockItems: { $sum: { $cond: [{ $eq: ['$stockStatus', 'out_of_stock'] }, 1, 0] } },
                },
              },
            ],
            statusRows: [
              { $group: { _id: '$stockStatus', count: { $sum: 1 }, stockValue: { $sum: '$stockValue' } } },
              { $sort: { count: -1 } },
            ],
            categoryRows: [
              { $group: { _id: '$category', count: { $sum: 1 }, stockValue: { $sum: '$stockValue' } } },
              { $sort: { stockValue: -1 } },
            ],
          },
        },
      ]),
      Order.aggregate([
        { $match: scopedQuery },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalOrders: { $sum: 1 },
                  orderValue: { $sum: '$total' },
                  pendingOrders: {
                    $sum: {
                      $cond: [{ $in: ['$status', ['pending', 'confirmed', 'processing', 'shipped']] }, 1, 0],
                    },
                  },
                  deliveredOrders: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
                  cancelledOrders: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
                },
              },
            ],
            statusRows: [
              { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$total' } } },
              { $sort: { count: -1 } },
            ],
            paymentStatusRows: [
              { $group: { _id: '$paymentStatus', count: { $sum: 1 }, amount: { $sum: '$total' } } },
              { $sort: { count: -1 } },
            ],
            monthlyRows: [
              { $match: getDateMatch('date', dashboardRange) },
              {
                $group: {
                  _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
                  orders: { $sum: 1 },
                  orderValue: { $sum: '$total' },
                  delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
                },
              },
              { $sort: { _id: 1 } },
            ],
          },
        },
      ]),
      Payment.aggregate([
        { $match: scopedQuery },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalPayments: { $sum: 1 },
                  totalAmount: { $sum: '$amount' },
                  completedAmount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$amount', 0] } },
                  pendingAmount: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] } },
                  failedAmount: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, '$amount', 0] } },
                  refundedAmount: { $sum: { $cond: [{ $eq: ['$status', 'refunded'] }, '$amount', 0] } },
                },
              },
            ],
            statusRows: [
              { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
              { $sort: { amount: -1 } },
            ],
            methodRows: [
              { $group: { _id: '$method', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
              { $sort: { amount: -1 } },
            ],
            monthlyRows: [
              { $match: getDateMatch('paymentDate', dashboardRange) },
              {
                $group: {
                  _id: { $dateToString: { format: '%Y-%m', date: '$paymentDate' } },
                  totalAmount: { $sum: '$amount' },
                  completedAmount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$amount', 0] } },
                  pendingAmount: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] } },
                },
              },
              { $sort: { _id: 1 } },
            ],
          },
        },
      ]),
      Delivery.aggregate([
        { $match: scopedQuery },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalDeliveries: { $sum: 1 },
                  deliveredDeliveries: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
                  activeDeliveries: {
                    $sum: {
                      $cond: [{ $in: ['$status', ['assigned', 'picked_up', 'dispatched', 'in_transit']] }, 1, 0],
                    },
                  },
                  failedDeliveries: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
                },
              },
            ],
            statusRows: [
              { $group: { _id: '$status', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            monthlyRows: [
              { $match: getDateMatch('createdAt', dashboardRange) },
              {
                $group: {
                  _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
                  deliveries: { $sum: 1 },
                  delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
                  failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
                },
              },
              { $sort: { _id: 1 } },
            ],
          },
        },
      ]),
      Expense.aggregate([
        { $match: { ...scopedQuery, paymentStatus: { $in: ['partial', 'unpaid'] }, balanceDue: { $gt: 0 } } },
        { $group: { _id: null, count: { $sum: 1 }, totalDue: { $sum: '$balanceDue' } } },
      ]),
      Employee.aggregate([
        { $match: scopedQuery },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalEmployees: { $sum: 1 },
                  activeEmployees: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
                  inactiveEmployees: { $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] } },
                  terminatedEmployees: { $sum: { $cond: [{ $eq: ['$status', 'terminated'] }, 1, 0] } },
                  monthlyPayroll: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, { $ifNull: ['$salary', 0] }, 0] } },
                },
              },
            ],
            statusRows: [
              { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: { $ifNull: ['$salary', 0] } } } },
              { $sort: { count: -1 } },
            ],
            departmentRows: [
              { $group: { _id: '$department', count: { $sum: 1 }, amount: { $sum: { $ifNull: ['$salary', 0] } } } },
              { $sort: { count: -1 } },
            ],
          },
        },
      ]),
      Salary.aggregate([
        { $match: { ...scopedQuery, status: { $ne: 'paid' }, balanceDue: { $gt: 0 } } },
        { $group: { _id: null, count: { $sum: 1 }, totalDue: { $sum: '$balanceDue' } } },
      ]),
      Product.aggregate([
        { $match: productScopedQuery },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalProducts: { $sum: 1 },
                  availableProducts: { $sum: { $cond: ['$isAvailable', 1, 0] } },
                  unavailableProducts: { $sum: { $cond: ['$isAvailable', 0, 1] } },
                  productStock: { $sum: { $ifNull: ['$stock', 0] } },
                },
              },
            ],
            categoryRows: [
              { $group: { _id: '$category', count: { $sum: 1 }, stock: { $sum: { $ifNull: ['$stock', 0] } } } },
              { $sort: { count: -1 } },
            ],
          },
        },
      ]),
      req.user?.role === 'owner'
        ? User.aggregate([
          {
            $facet: {
              summary: [
                {
                  $group: {
                    _id: null,
                    totalUsers: { $sum: 1 },
                    activeUsers: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
                    inactiveUsers: { $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] } },
                    owners: { $sum: { $cond: [{ $eq: ['$role', 'owner'] }, 1, 0] } },
                    managers: { $sum: { $cond: [{ $eq: ['$role', 'manager'] }, 1, 0] } },
                    customers: { $sum: { $cond: [{ $eq: ['$role', 'customer'] }, 1, 0] } },
                    managersWithoutBranch: {
                      $sum: {
                        $cond: [
                          { $and: [{ $eq: ['$role', 'manager'] }, { $eq: [{ $ifNull: ['$branch', null] }, null] }] },
                          1,
                          0,
                        ],
                      },
                    },
                  },
                },
              ],
              statusRows: [
                { $group: { _id: '$status', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
              ],
              roleRows: [
                { $group: { _id: '$role', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
              ],
              recentRows: [
                { $sort: { createdAt: -1 } },
                { $limit: 5 },
                { $project: { name: 1, email: 1, role: 1, status: 1, createdAt: 1 } },
              ],
            },
          },
        ])
        : Promise.resolve([]),
      buildSalesRows(dashboardRange, scopedQuery),
      buildExpenseRows(dashboardRange, scopedQuery),
    ]);

    const dashboardAnimalsWithMilk = await attachLatestMilkProduction(dashboardAnimals);

    const attendanceSummary = todayAttendanceRows.reduce((acc, row) => {
      acc[row._id || 'present'] = row.count || 0;
      return acc;
    }, { present: 0, absent: 0, leave: 0 });

    const animalAnalytics = animalAnalyticsRows[0] || {};
    const animalSummaryRow = animalAnalytics.summary?.[0] || {};
    const animalStatusRows = formatDistributionRows(
      animalAnalytics.statusRows || [],
      ['active', 'sold', 'deceased'],
      ['#10b981', '#3b82f6', '#ef4444']
    );
    const animalHealthRows = formatDistributionRows(
      animalAnalytics.healthRows || [],
      ['healthy', 'sick', 'recovering', 'critical'],
      ['#10b981', '#ef4444', '#f59e0b', '#991b1b']
    );
    const animalGenderRows = formatDistributionRows(
      animalAnalytics.genderRows || [],
      ['Female', 'Male'],
      ['#14b8a6', '#6366f1']
    );
    const animalSummary = {
      totalAnimals: animalSummaryRow.totalAnimals || 0,
      activeAnimals: animalSummaryRow.activeAnimals || 0,
      soldAnimals: animalSummaryRow.soldAnimals || 0,
      deceasedAnimals: animalSummaryRow.deceasedAnimals || 0,
      femaleAnimals: animalSummaryRow.femaleAnimals || 0,
      maleAnimals: animalSummaryRow.maleAnimals || 0,
      milkingEligibleAnimals: animalSummaryRow.milkingEligibleAnimals || 0,
      healthyAnimals: countFromRows(animalAnalytics.healthRows, 'healthy'),
      sickAnimals: countFromRows(animalAnalytics.healthRows, 'sick'),
      recoveringAnimals: countFromRows(animalAnalytics.healthRows, 'recovering'),
      criticalAnimals: countFromRows(animalAnalytics.healthRows, 'critical'),
      followUpsDue: animalFollowUpRows[0]?.count || 0,
      overdueVaccinations: overdueVaccinationRows[0]?.count || 0,
      upcomingVaccinations: upcomingVaccinations.length,
    };

    const milkDailyData = milkDailyRows.map((row) => ({
      key: row._id,
      date: new Date(`${row._id}T00:00:00.000Z`).toLocaleDateString('default', { month: 'short', day: 'numeric' }),
      liters: roundMoney(row.liters),
      records: row.records || 0,
    }));
    const milkSummary = {
      todayMilk: roundMoney(todayMilkResult[0]?.total || 0),
      last14DaysMilk: roundMoney(milkDailyRows.reduce((sum, row) => sum + (row.liters || 0), 0)),
      averageDailyMilk: roundMoney(milkDailyRows.reduce((sum, row) => sum + (row.liters || 0), 0) / 14),
      recordCount: milkDailyRows.reduce((sum, row) => sum + (row.records || 0), 0),
      shiftRows: milkShiftRows.map((row) => ({
        shift: row._id || 'unknown',
        label: titleCase(row._id || 'unknown'),
        liters: roundMoney(row.liters),
        records: row.records || 0,
      })),
      qualityRows: milkQualityRows.map((row) => ({
        quality: row._id || 'unknown',
        label: `Grade ${row._id || '-'}`,
        liters: roundMoney(row.liters),
        records: row.records || 0,
      })),
    };

    const inventoryAnalytics = inventoryAnalyticsRows[0] || {};
    const inventorySummaryRow = inventoryAnalytics.summary?.[0] || {};
    const inventoryStatusRows = formatDistributionRows(
      inventoryAnalytics.statusRows || [],
      ['in_stock', 'low', 'critical', 'out_of_stock'],
      ['#10b981', '#f59e0b', '#f97316', '#ef4444']
    );
    const inventorySummary = {
      totalItems: inventorySummaryRow.totalItems || 0,
      stockValue: roundMoney(inventorySummaryRow.stockValue || 0),
      lowStockItems: inventorySummaryRow.lowStockItems || 0,
      criticalStockItems: inventorySummaryRow.criticalStockItems || 0,
      outOfStockItems: inventorySummaryRow.outOfStockItems || 0,
      categoryRows: (inventoryAnalytics.categoryRows || []).map((row, index) => ({
        category: row._id || 'other',
        label: titleCase(row._id || 'other'),
        count: row.count || 0,
        stockValue: roundMoney(row.stockValue || 0),
        color: ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#6b7280'][index % 5],
      })),
    };

    const orderAnalytics = orderAnalyticsRows[0] || {};
    const orderSummaryRow = orderAnalytics.summary?.[0] || {};
    const orderStatusRows = formatDistributionRows(
      orderAnalytics.statusRows || [],
      ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      ['#f59e0b', '#3b82f6', '#6366f1', '#8b5cf6', '#10b981', '#ef4444']
    );
    const orderSummary = {
      totalOrders: orderSummaryRow.totalOrders || 0,
      orderValue: roundMoney(orderSummaryRow.orderValue || 0),
      pendingOrders: orderSummaryRow.pendingOrders || 0,
      deliveredOrders: orderSummaryRow.deliveredOrders || 0,
      cancelledOrders: orderSummaryRow.cancelledOrders || 0,
      completionRate: orderSummaryRow.totalOrders
        ? roundPercent(((orderSummaryRow.deliveredOrders || 0) / orderSummaryRow.totalOrders) * 100)
        : 0,
    };

    const paymentAnalytics = paymentAnalyticsRows[0] || {};
    const paymentSummaryRow = paymentAnalytics.summary?.[0] || {};
    const paymentStatusRows = formatDistributionRows(
      paymentAnalytics.statusRows || [],
      ['completed', 'pending', 'failed', 'refunded'],
      ['#10b981', '#f59e0b', '#ef4444', '#0ea5e9']
    );
    const paymentMethodRows = formatDistributionRows(
      paymentAnalytics.methodRows || [],
      [],
      ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#6b7280']
    );
    const paymentSummary = {
      totalPayments: paymentSummaryRow.totalPayments || 0,
      totalAmount: roundMoney(paymentSummaryRow.totalAmount || 0),
      completedAmount: roundMoney(paymentSummaryRow.completedAmount || 0),
      pendingAmount: roundMoney(paymentSummaryRow.pendingAmount || 0),
      failedAmount: roundMoney(paymentSummaryRow.failedAmount || 0),
      refundedAmount: roundMoney(paymentSummaryRow.refundedAmount || 0),
      collectionRate: paymentSummaryRow.totalAmount
        ? roundPercent(((paymentSummaryRow.completedAmount || 0) / paymentSummaryRow.totalAmount) * 100)
        : 0,
      pendingBankTransfers,
      pendingCodPayments,
      failedOrRefundedPayments,
    };

    const deliveryAnalytics = deliveryAnalyticsRows[0] || {};
    const deliverySummaryRow = deliveryAnalytics.summary?.[0] || {};
    const deliveryStatusRows = formatDistributionRows(
      deliveryAnalytics.statusRows || [],
      ['pending', 'assigned', 'picked_up', 'dispatched', 'in_transit', 'delivered', 'failed', 'canceled'],
      ['#f59e0b', '#3b82f6', '#6366f1', '#8b5cf6', '#0ea5e9', '#10b981', '#ef4444', '#6b7280']
    );
    const deliverySummary = {
      totalDeliveries: deliverySummaryRow.totalDeliveries || 0,
      deliveredDeliveries: deliverySummaryRow.deliveredDeliveries || 0,
      activeDeliveries: deliverySummaryRow.activeDeliveries || 0,
      failedDeliveries: deliverySummaryRow.failedDeliveries || 0,
      deliveryRate: deliverySummaryRow.totalDeliveries
        ? roundPercent(((deliverySummaryRow.deliveredDeliveries || 0) / deliverySummaryRow.totalDeliveries) * 100)
        : 0,
    };

    const financialTrend = mergeFinancialRows(dashboardSalesRows, dashboardExpenseRows);
    const financialTotals = summarizeRows(financialTrend, [
      'sales',
      'received',
      'due',
      'expenses',
      'expensePaid',
      'expenseDue',
      'profit',
      'cashResult',
    ]);
    const totalRevenue = (totalRevenueResult[0]?.total || 0) + (animalSalesResult[0]?.total || 0);
    const totalExpenses = totalExpensesResult[0]?.total || 0;
    const financeSummary = {
      totalRevenue: roundMoney(totalRevenue),
      totalExpenses: roundMoney(totalExpenses),
      netProfit: roundMoney(totalRevenue - totalExpenses),
      periodRevenue: financialTotals.sales || 0,
      periodExpenses: financialTotals.expenses || 0,
      periodProfit: financialTotals.profit || 0,
      cashReceived: financialTotals.received || 0,
      cashDue: financialTotals.due || 0,
      expenseDue: financialTotals.expenseDue || 0,
      unpaidExpenseCount: expenseDueRows[0]?.count || 0,
      unpaidExpenseTotal: roundMoney(expenseDueRows[0]?.totalDue || 0),
    };

    const employeeAnalytics = employeeAnalyticsRows[0] || {};
    const employeeSummaryRow = employeeAnalytics.summary?.[0] || {};
    const salaryDueSummary = salaryDueRows[0] || {};
    const teamSummary = {
      totalEmployees: employeeSummaryRow.totalEmployees || 0,
      activeEmployees: employeeSummaryRow.activeEmployees || 0,
      inactiveEmployees: employeeSummaryRow.inactiveEmployees || 0,
      terminatedEmployees: employeeSummaryRow.terminatedEmployees || 0,
      monthlyPayroll: roundMoney(employeeSummaryRow.monthlyPayroll || 0),
      todayPresent: attendanceSummary.present || 0,
      todayAbsent: attendanceSummary.absent || 0,
      todayLeave: attendanceSummary.leave || 0,
      pendingSalaries: salaryDueSummary.count || pendingSalaries.length,
      salaryDue: roundMoney(salaryDueSummary.totalDue || 0),
      openSalaryAdvances: openSalaryAdvances.length,
    };
    const employeeStatusRows = formatDistributionRows(
      employeeAnalytics.statusRows || [],
      ['active', 'inactive', 'terminated'],
      ['#10b981', '#6b7280', '#ef4444']
    );
    const attendanceRows = [
      { key: 'present', status: 'present', label: 'Present', count: attendanceSummary.present || 0, color: '#10b981' },
      { key: 'absent', status: 'absent', label: 'Absent', count: attendanceSummary.absent || 0, color: '#ef4444' },
      { key: 'leave', status: 'leave', label: 'Leave', count: attendanceSummary.leave || 0, color: '#f59e0b' },
    ];

    const productAnalytics = productAnalyticsRows[0] || {};
    const productSummaryRow = productAnalytics.summary?.[0] || {};
    const productSummary = {
      totalProducts: productSummaryRow.totalProducts || 0,
      availableProducts: productSummaryRow.availableProducts || 0,
      unavailableProducts: productSummaryRow.unavailableProducts || 0,
      productStock: productSummaryRow.productStock || 0,
    };

    const userAnalytics = req.user?.role === 'owner' ? (userAnalyticsRows[0] || {}) : null;
    const userSummaryRow = userAnalytics?.summary?.[0] || {};
    const userSummary = userAnalytics ? {
      totalUsers: userSummaryRow.totalUsers || 0,
      activeUsers: userSummaryRow.activeUsers || 0,
      inactiveUsers: userSummaryRow.inactiveUsers || 0,
      owners: userSummaryRow.owners || 0,
      managers: userSummaryRow.managers || 0,
      customers: userSummaryRow.customers || 0,
      managersWithoutBranch: userSummaryRow.managersWithoutBranch || 0,
    } : null;
    const userStatusRows = userAnalytics
      ? formatDistributionRows(userAnalytics.statusRows || [], ['active', 'inactive'], ['#10b981', '#6b7280'])
      : [];
    const userRoleRows = userAnalytics
      ? formatDistributionRows(userAnalytics.roleRows || [], ['owner', 'manager', 'customer'], ['#8b5cf6', '#3b82f6', '#10b981'])
      : [];

    const charts = {
      financialTrend,
      milkDaily: milkDailyData,
      animalHealth: animalHealthRows,
      animalStatus: animalStatusRows,
      animalGender: animalGenderRows,
      inventoryStatus: inventoryStatusRows,
      orderStatus: orderStatusRows,
      paymentStatus: paymentStatusRows,
      paymentMethods: paymentMethodRows,
      deliveryStatus: deliveryStatusRows,
      attendance: attendanceRows,
      employeeStatus: employeeStatusRows,
      userStatus: userStatusRows,
      userRoles: userRoleRows,
    };

    const modules = {
      finance: {
        priority: 1,
        title: 'Financial Health',
        summary: financeSummary,
      },
      animals: {
        priority: 2,
        title: 'Animals & Milk',
        summary: animalSummary,
        distributions: {
          status: animalStatusRows,
          health: animalHealthRows,
          gender: animalGenderRows,
        },
      },
      milk: {
        priority: 2,
        title: 'Milk Production',
        summary: milkSummary,
      },
      orders: {
        priority: 3,
        title: 'Orders',
        summary: orderSummary,
        distributions: {
          status: orderStatusRows,
        },
      },
      payments: {
        priority: 3,
        title: 'Payments',
        summary: paymentSummary,
        distributions: {
          status: paymentStatusRows,
          methods: paymentMethodRows,
        },
      },
      deliveries: {
        priority: 3,
        title: 'Deliveries',
        summary: deliverySummary,
        distributions: {
          status: deliveryStatusRows,
        },
      },
      inventory: {
        priority: 4,
        title: 'Inventory',
        summary: inventorySummary,
        distributions: {
          status: inventoryStatusRows,
        },
      },
      team: {
        priority: 5,
        title: 'Team & Payroll',
        summary: teamSummary,
        distributions: {
          attendance: attendanceRows,
          employees: employeeStatusRows,
        },
      },
      products: {
        priority: 6,
        title: 'Products',
        summary: productSummary,
      },
      users: userSummary ? {
        priority: 7,
        title: 'Users & Access',
        summary: userSummary,
        distributions: {
          status: userStatusRows,
          roles: userRoleRows,
        },
        recentUsers: userAnalytics.recentRows || [],
      } : null,
    };

    const actionQueues = [
      {
        key: 'bank-transfers',
        module: 'payments',
        label: 'Bank transfers to review',
        value: pendingBankTransfers,
        tone: pendingBankTransfers > 0 ? 'amber' : 'green',
        path: '/admin/payments',
      },
      {
        key: 'sick-animals',
        module: 'animals',
        label: 'Sick or critical animals',
        value: animalSummary.sickAnimals + animalSummary.criticalAnimals,
        tone: animalSummary.sickAnimals + animalSummary.criticalAnimals > 0 ? 'red' : 'green',
        path: '/admin/animals',
      },
      {
        key: 'vaccinations',
        module: 'animals',
        label: 'Vaccinations due soon',
        value: animalSummary.upcomingVaccinations + animalSummary.overdueVaccinations,
        tone: animalSummary.overdueVaccinations > 0 ? 'red' : 'amber',
        path: '/admin/animals/vaccinations',
      },
      {
        key: 'low-stock',
        module: 'inventory',
        label: 'Low or out of stock',
        value: inventorySummary.lowStockItems,
        tone: inventorySummary.lowStockItems > 0 ? 'amber' : 'green',
        path: '/admin/inventory',
      },
      {
        key: 'pending-orders',
        module: 'orders',
        label: 'Orders in progress',
        value: orderSummary.pendingOrders,
        tone: orderSummary.pendingOrders > 0 ? 'blue' : 'green',
        path: '/admin/orders/history',
      },
      {
        key: 'salary-due',
        module: 'team',
        label: 'Salary follow-ups',
        value: teamSummary.pendingSalaries,
        tone: teamSummary.pendingSalaries > 0 ? 'amber' : 'green',
        path: '/admin/salary',
      },
      {
        key: 'unread-inquiries',
        module: 'inquiries',
        label: 'Unread inquiries',
        value: unreadInquiries,
        tone: unreadInquiries > 0 ? 'blue' : 'green',
        path: '/admin/inquiries',
      },
      ...(userSummary ? [{
        key: 'manager-branch',
        module: 'users',
        label: 'Managers without branch',
        value: userSummary.managersWithoutBranch,
        tone: userSummary.managersWithoutBranch > 0 ? 'amber' : 'green',
        path: '/admin/users',
      }] : []),
    ];

    res.json({
      generatedAt: new Date(),
      scope: {
        role: req.user?.role || 'user',
        branch: userBranchId || null,
      },
      dashboardRange: {
        key: dashboardRange.period,
        label: dashboardRange.label,
        from: dashboardRange.start,
        to: dashboardRange.end,
      },
      modules,
      charts,
      actionQueues,
      totalAnimals: animalSummary.totalAnimals || totalAnimals,
      activeAnimals: animalSummary.activeAnimals || totalAnimals,
      totalRevenue,
      totalExpenses,
      totalOrders,
      todayMilk: milkSummary.todayMilk,
      lowStockItems,
      pendingOrders,
      activeVendors,
      paymentAlerts: {
        pendingBankTransfers,
        pendingCodPayments,
        failedOrRefundedPayments,
      },
      operationAlerts: {
        sickAnimalCount,
        upcomingVaccinations: upcomingVaccinations.length,
        todayPresent: attendanceSummary.present || 0,
        todayAbsent: attendanceSummary.absent || 0,
        todayLeave: attendanceSummary.leave || 0,
        pendingSalaries: pendingSalaries.length,
        openSalaryAdvances: openSalaryAdvances.length,
        unreadInquiries,
        draftContent: draftContentRows.length,
      },
      productRevenueSplit: productRevenueSplit.map((row, index) => ({
        ...row,
        label: titleCase(row.category),
        color: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6', '#6366f1', '#6b7280'][index % 8],
      })),
      lowStockRows: lowStockRows.map((item) => ({
        _id: item._id,
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        unit: item.unit,
        minStock: item.minStock,
        reorderQuantity: item.reorderQuantity,
      })),
      recentOrders: recentOrders.map((order) => ({
        _id: order._id,
        customer: order.customer,
        total: roundMoney(order.total),
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        date: order.date,
        branchName: order.branch?.name || '-',
      })),
      recentPayments: recentPayments.map((payment) => ({
        _id: payment._id,
        customer: payment.order?.customer || '-',
        orderStatus: payment.order?.status || '-',
        amount: roundMoney(payment.amount),
        method: payment.method,
        status: payment.status,
        transactionRef: payment.transactionRef || '',
        paymentDate: payment.paymentDate,
        verifiedAt: payment.verifiedAt,
        hasReceipt: Boolean(payment.receipt?.secureUrl || payment.receipt?.dataUrl || payment.receipt?.uploadedAt),
      })),
      recentDeliveries: recentDeliveries.map((delivery) => ({
        _id: delivery._id,
        customer: delivery.order?.customer || '-',
        orderStatus: delivery.order?.status || '-',
        paymentStatus: delivery.order?.paymentStatus || '-',
        status: delivery.status,
        riderName: delivery.riderName || '',
        riderPhone: delivery.riderPhone || '',
        vehicleNumber: delivery.vehicleNumber || '',
        estimatedDelivery: delivery.estimatedDelivery,
        deliveredAt: delivery.deliveredAt,
        failedReason: delivery.failedReason || '',
      })),
      dashboardAnimals: dashboardAnimalsWithMilk.map((animal) => ({
        _id: animal._id,
        tag: animal.tag,
        name: animal.name,
        breed: animal.breed,
        milkProduction: animal.milkProduction || 0,
        healthStatus: animal.healthStatus,
        status: animal.status,
        branchName: animal.branch?.name || '-',
        createdAt: animal.createdAt,
      })),
      recentAnimals: recentAnimals.map((animal) => ({
        _id: animal._id,
        tag: animal.tag,
        name: animal.name,
        breed: animal.breed,
        gender: animal.gender,
        status: animal.status,
        healthStatus: animal.healthStatus,
        branchName: animal.branch?.name || '-',
        createdAt: animal.createdAt,
      })),
      recentHealthRecords: recentHealthRecords.map((record) => ({
        _id: record._id,
        animalName: record.animalName || 'Animal',
        animalTag: record.animalTag || '',
        condition: record.condition,
        treatment: record.treatment || '',
        doctorName: record.doctorName || record.veterinarian || '',
        treatmentCost: roundMoney(record.treatmentCost || 0),
        date: record.date,
      })),
      upcomingVaccinations: upcomingVaccinations.map((vaccination) => ({
        _id: vaccination._id,
        animalName: vaccination.animalName || 'Animal',
        animalTag: vaccination.animalTag || '',
        vaccineName: vaccination.vaccineName,
        doctorName: vaccination.doctorName || vaccination.veterinarian || '',
        nextDueDate: vaccination.nextDueDate,
      })),
      recentMilkRecords: recentMilkRecords.map((record) => ({
        _id: record._id,
        animalName: record.animalName || 'Animal',
        animalTag: record.animalTag || '',
        quantity: record.quantity || 0,
        shift: record.shift,
        quality: record.quality,
        date: record.date,
      })),
      recentInventoryMovements: recentInventoryMovements.map((movement) => ({
        _id: movement._id,
        itemName: movement.inventory?.name || 'Inventory item',
        category: movement.inventory?.category || '',
        type: movement.type,
        quantity: movement.quantity,
        unit: movement.unit,
        vendorName: movement.vendor?.name || movement.vendorName || '',
        totalCost: roundMoney(movement.totalCost || 0),
        paymentStatus: movement.paymentStatus || '',
        balanceDue: roundMoney(movement.balanceDue || 0),
        date: movement.date,
      })),
      recentExpenses: recentExpenses.map((expense) => ({
        _id: expense._id,
        title: expense.title,
        category: expense.category,
        amount: roundMoney(expense.amount),
        amountPaid: roundMoney(expense.amountPaid || 0),
        balanceDue: roundMoney(expense.balanceDue || 0),
        paymentStatus: expense.paymentStatus,
        paidTo: expense.vendor?.name || expense.paidTo,
        source: expense.source,
        date: expense.date,
      })),
      todayAttendance: attendanceSummary,
      recentAttendance: recentAttendance.map((attendance) => ({
        _id: attendance._id,
        employeeName: attendance.employee?.name || attendance.employeeName || 'Employee',
        position: attendance.employee?.position || '',
        department: attendance.employee?.department || '',
        status: attendance.status,
        date: attendance.date,
        checkIn: attendance.checkIn,
        checkOut: attendance.checkOut,
      })),
      pendingSalaries: pendingSalaries.map((salary) => ({
        _id: salary._id,
        employeeName: salary.employee?.name || salary.employeeName || 'Employee',
        position: salary.employee?.position || '',
        month: salary.month,
        year: salary.year,
        netPayable: roundMoney(salary.netPayable || salary.amount || 0),
        amountPaid: roundMoney(salary.amountPaid || 0),
        balanceDue: roundMoney(salary.balanceDue || 0),
        status: salary.status,
      })),
      openSalaryAdvances: openSalaryAdvances.map((advance) => ({
        _id: advance._id,
        employeeName: advance.employee?.name || advance.employeeName || 'Employee',
        position: advance.employee?.position || '',
        amount: roundMoney(advance.amount),
        appliedAmount: roundMoney(advance.appliedAmount || 0),
        remainingAmount: roundMoney(advance.remainingAmount || 0),
        reason: advance.reason || '',
        status: advance.status,
        date: advance.date,
      })),
      recentInquiries: recentInquiries.map((message) => ({
        _id: message._id,
        name: message.name,
        email: message.email,
        subject: message.subject,
        status: message.status,
        isRead: message.isRead,
        replyEmailSent: message.replyEmailSent,
        replyDeliveryStatus: message.replyDeliveryStatus,
        createdAt: message.createdAt,
        repliedAt: message.repliedAt,
      })),
      draftContent: draftContentRows.map((content) => ({
        _id: content._id,
        page: content.page,
        status: content.status,
        updatedAt: content.updatedAt,
        publishedAt: content.publishedAt,
      })),
      recentContentUpdates: recentContentUpdates.map((content) => ({
        _id: content._id,
        page: content.page,
        status: content.status,
        updatedAt: content.updatedAt,
        publishedAt: content.publishedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get sales report with monthly breakdown
 * @route   GET /api/reports/sales
 * @access  Owner
 */
const getSalesReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const monthlyData = range.isFuture ? await buildSalesForecastRows(range, branchQuery) : await buildSalesRows(range, branchQuery);
    const totals = summarizeRows(monthlyData, ['sales', 'received', 'due', 'orders', 'animalSales']);

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: range.isFuture,
      },
      monthlyData,
      totalSales: totals.sales || 0,
      totalReceived: totals.received || 0,
      totalDue: totals.due || 0,
      totalOrders: totals.orders || 0,
      totalAnimalSales: totals.animalSales || 0,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get expense report with category breakdown
 * @route   GET /api/reports/expenses
 * @access  Owner
 */
const getExpenseReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const categoryColors = {
      feed: '#10b981',
      medical: '#3b82f6',
      animals: '#22c55e',
      supplies: '#14b8a6',
      equipment: '#6366f1',
      utilities: '#f59e0b',
      salary: '#8b5cf6',
      maintenance: '#ef4444',
      transport: '#ec4899',
      other: '#6b7280',
    };

    const [
      byCategory,
      bySource,
      byStatus,
      monthlyData,
      recentDueExpenses,
    ] = await Promise.all([
      range.isFuture ? [] : Expense.aggregate([
        { $match: { ...branchQuery, ...getDateMatch('date', range) } },
        {
          $group: {
            _id: '$category',
            value: { $sum: '$amount' },
            paid: { $sum: { $ifNull: ['$amountPaid', 0] } },
            due: { $sum: { $ifNull: ['$balanceDue', 0] } },
          },
        },
        { $sort: { value: -1 } },
      ]),
      range.isFuture ? [] : Expense.aggregate([
        { $match: { ...branchQuery, ...getDateMatch('date', range) } },
        {
          $group: {
            _id: '$source',
            amount: { $sum: '$amount' },
            paid: { $sum: { $ifNull: ['$amountPaid', 0] } },
            due: { $sum: { $ifNull: ['$balanceDue', 0] } },
            count: { $sum: 1 },
          },
        },
        { $sort: { amount: -1 } },
      ]),
      range.isFuture ? [] : Expense.aggregate([
        { $match: { ...branchQuery, ...getDateMatch('date', range) } },
        {
          $group: {
            _id: '$paymentStatus',
            amount: { $sum: '$amount' },
            paid: { $sum: { $ifNull: ['$amountPaid', 0] } },
            due: { $sum: { $ifNull: ['$balanceDue', 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
      range.isFuture ? buildExpenseForecastRows(range, branchQuery) : buildExpenseRows(range, branchQuery),
      range.isFuture ? [] : Expense.find({
        ...branchQuery,
        paymentStatus: { $in: ['partial', 'unpaid'] },
        balanceDue: { $gt: 0 },
        ...getDateMatch('date', range),
      })
        .select('title category amount amountPaid balanceDue paymentStatus paidTo vendor date paymentDueDate source')
        .populate('vendor', 'name contact category')
        .sort({ paymentDueDate: 1, date: -1 })
        .limit(10),
    ]);

    const formattedCategories = byCategory.map((c) => ({
      name: titleCase(c._id),
      value: roundMoney(c.value),
      paid: roundMoney(c.paid),
      due: roundMoney(c.due),
      color: categoryColors[c._id] || '#6b7280',
    }));

    const totals = summarizeRows(monthlyData, ['expenses', 'expensePaid', 'expenseDue']);

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: range.isFuture,
      },
      byCategory: formattedCategories,
      bySource: bySource.map((row) => ({
        source: row._id || 'manual',
        label: titleCase(row._id || 'manual'),
        amount: roundMoney(row.amount),
        paid: roundMoney(row.paid),
        due: roundMoney(row.due),
        count: row.count || 0,
      })),
      byStatus: byStatus.map((row) => ({
        status: row._id || 'unpaid',
        label: titleCase(row._id || 'unpaid'),
        amount: roundMoney(row.amount),
        paid: roundMoney(row.paid),
        due: roundMoney(row.due),
        count: row.count || 0,
      })),
      monthlyData,
      recentDueExpenses,
      totalExpenses: totals.expenses || 0,
      totalPaid: totals.expensePaid || 0,
      totalDue: totals.expenseDue || 0,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get vendor payable report
 * @route   GET /api/reports/vendors
 * @access  Owner, Manager
 */
const getVendorReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const vendorFilter = {};
    const vendors = await Vendor.find(vendorFilter).sort({ status: 1, name: 1 });

    const expenseStats = range.isFuture ? [] : await Expense.aggregate([
      { $match: { vendor: { $ne: null }, ...branchQuery, ...getDateMatch('date', range) } },
      {
        $group: {
          _id: '$vendor',
          totalPurchased: { $sum: '$amount' },
          totalPaid: { $sum: { $ifNull: ['$amountPaid', 0] } },
          totalDue: { $sum: { $ifNull: ['$balanceDue', 0] } },
          transactionCount: { $sum: 1 },
          inventoryPurchases: {
            $sum: {
              $cond: [{ $eq: ['$source', 'inventory_purchase'] }, '$amount', 0],
            },
          },
          animalPurchases: {
            $sum: {
              $cond: [{ $eq: ['$source', 'animal_purchase'] }, '$amount', 0],
            },
          },
          manualExpenses: {
            $sum: {
              $cond: [{ $in: ['$source', ['manual', 'animal_health', 'animal_vaccination']] }, '$amount', 0],
            },
          },
          lastActivity: { $max: '$date' },
        },
      },
    ]);

    const expenseMap = new Map(expenseStats.map((row) => [row._id?.toString(), row]));

    const vendorsData = vendors.map((vendor) => {
      const stats = expenseMap.get(vendor._id.toString()) || {};
      return {
        _id: vendor._id,
        name: vendor.name,
        category: vendor.category,
        contact: vendor.contact,
        contactPerson: vendor.contactPerson,
        status: vendor.status,
        totalPurchased: roundMoney(stats.totalPurchased || 0),
        totalPaid: roundMoney(stats.totalPaid || 0),
        totalDue: roundMoney(stats.totalDue || 0),
        transactionCount: stats.transactionCount || 0,
        inventoryPurchases: roundMoney(stats.inventoryPurchases || 0),
        animalPurchases: roundMoney(stats.animalPurchases || 0),
        manualExpenses: roundMoney(stats.manualExpenses || 0),
        lastActivity: stats.lastActivity || null,
      };
    }).sort((a, b) => b.totalDue - a.totalDue || b.totalPurchased - a.totalPurchased);

    const totals = summarizeRows(vendorsData, ['totalPurchased', 'totalPaid', 'totalDue', 'inventoryPurchases', 'animalPurchases', 'manualExpenses']);

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: range.isFuture,
      },
      vendors: vendorsData,
      topPayables: vendorsData.filter((row) => row.totalDue > 0).slice(0, 8),
      summary: {
        totalVendors: vendors.length,
        activeVendors: vendors.filter((vendor) => vendor.status === 'active').length,
        totalPurchased: totals.totalPurchased || 0,
        totalPaid: totals.totalPaid || 0,
        totalDue: totals.totalDue || 0,
        inventoryPurchases: totals.inventoryPurchases || 0,
        animalPurchases: totals.animalPurchases || 0,
        manualExpenses: totals.manualExpenses || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get inventory valuation and stock movement report
 * @route   GET /api/reports/inventory
 * @access  Owner, Manager
 */
const getInventoryReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const [
      summaryRows,
      categoryRows,
      movementsByType,
      monthlyMovements,
      stockRows,
      lowStockRows,
    ] = await Promise.all([
      Inventory.aggregate([
        { $match: branchQuery },
        {
          $group: {
            _id: null,
            totalItems: { $sum: 1 },
            stockValue: { $sum: { $multiply: [{ $ifNull: ['$quantity', 0] }, { $ifNull: ['$price', 0] }] } },
            lowStockItems: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$minStock', 0] }, { $lte: ['$quantity', '$minStock'] }] },
                  1,
                  0,
                ],
              },
            },
            outOfStockItems: { $sum: { $cond: [{ $lte: ['$quantity', 0] }, 1, 0] } },
            reorderValue: { $sum: { $multiply: [{ $ifNull: ['$reorderQuantity', 0] }, { $ifNull: ['$price', 0] }] } },
          },
        },
      ]),
      Inventory.aggregate([
        { $match: branchQuery },
        {
          $group: {
            _id: '$category',
            items: { $sum: 1 },
            quantityValue: { $sum: { $multiply: [{ $ifNull: ['$quantity', 0] }, { $ifNull: ['$price', 0] }] } },
            lowStockItems: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$minStock', 0] }, { $lte: ['$quantity', '$minStock'] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $sort: { quantityValue: -1 } },
      ]),
      InventoryMovement.aggregate([
        { $match: { ...branchQuery, ...getDateMatch('date', range) } },
        {
          $group: {
            _id: '$type',
            quantity: { $sum: '$quantity' },
            totalCost: { $sum: { $ifNull: ['$totalCost', 0] } },
            amountPaid: { $sum: { $ifNull: ['$amountPaid', 0] } },
            balanceDue: { $sum: { $ifNull: ['$balanceDue', 0] } },
            count: { $sum: 1 },
          },
        },
        { $sort: { totalCost: -1 } },
      ]),
      InventoryMovement.aggregate([
        { $match: { ...branchQuery, ...getDateMatch('date', range) } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
            purchaseCost: {
              $sum: {
                $cond: [{ $in: ['$type', ['opening_stock', 'purchase']] }, { $ifNull: ['$totalCost', 0] }, 0],
              },
            },
            purchasePaid: {
              $sum: {
                $cond: [{ $in: ['$type', ['opening_stock', 'purchase']] }, { $ifNull: ['$amountPaid', 0] }, 0],
              },
            },
            purchaseDue: {
              $sum: {
                $cond: [{ $in: ['$type', ['opening_stock', 'purchase']] }, { $ifNull: ['$balanceDue', 0] }, 0],
              },
            },
            stockInQty: {
              $sum: {
                $cond: [{ $in: ['$type', ['opening_stock', 'purchase', 'adjustment_in']] }, '$quantity', 0],
              },
            },
            stockOutQty: {
              $sum: {
                $cond: [{ $in: ['$type', ['usage', 'waste', 'return_to_vendor', 'adjustment_out']] }, '$quantity', 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Inventory.find(branchQuery)
        .select('name category quantity unit minStock reorderQuantity price vendor supplier itemCode expiryDate storageLocation')
        .populate('vendor', 'name category contact')
        .sort({ category: 1, name: 1 })
        .limit(200),
      Inventory.find({ ...branchQuery, minStock: { $gt: 0 }, $expr: { $lte: ['$quantity', '$minStock'] } })
        .select('name category quantity unit minStock reorderQuantity price vendor supplier')
        .populate('vendor', 'name category contact')
        .sort({ quantity: 1 })
        .limit(20),
    ]);

    const summary = summaryRows[0] || {};
    const formattedMonthly = monthlyMovements.map((row) => ({
      key: row._id,
      month: monthLabel(row._id),
      purchaseCost: roundMoney(row.purchaseCost),
      purchasePaid: roundMoney(row.purchasePaid),
      purchaseDue: roundMoney(row.purchaseDue),
      stockInQty: roundMoney(row.stockInQty),
      stockOutQty: roundMoney(row.stockOutQty),
    }));
    const movementTotals = summarizeRows(formattedMonthly, ['purchaseCost', 'purchasePaid', 'purchaseDue', 'stockInQty', 'stockOutQty']);

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: range.isFuture,
      },
      summary: {
        totalItems: summary.totalItems || 0,
        stockValue: roundMoney(summary.stockValue || 0),
        lowStockItems: summary.lowStockItems || 0,
        outOfStockItems: summary.outOfStockItems || 0,
        reorderValue: roundMoney(summary.reorderValue || 0),
        purchaseCost: movementTotals.purchaseCost || 0,
        purchasePaid: movementTotals.purchasePaid || 0,
        purchaseDue: movementTotals.purchaseDue || 0,
      },
      categoryRows: categoryRows.map((row) => ({
        category: row._id || 'other',
        label: titleCase(row._id || 'other'),
        items: row.items || 0,
        stockValue: roundMoney(row.quantityValue || 0),
        lowStockItems: row.lowStockItems || 0,
      })),
      movementRows: movementsByType.map((row) => ({
        type: row._id,
        label: titleCase(row._id),
        quantity: roundMoney(row.quantity),
        totalCost: roundMoney(row.totalCost),
        amountPaid: roundMoney(row.amountPaid),
        balanceDue: roundMoney(row.balanceDue),
        count: row.count || 0,
      })),
      monthlyData: formattedMonthly,
      stockRows: stockRows.map((item) => ({
        _id: item._id,
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        unit: item.unit,
        minStock: item.minStock,
        reorderQuantity: item.reorderQuantity,
        price: item.price,
        stockValue: roundMoney((item.quantity || 0) * (item.price || 0)),
        vendorName: item.vendor?.name || item.supplier || '-',
        status: item.quantity <= 0 ? 'out_of_stock' : item.minStock > 0 && item.quantity <= item.minStock ? 'low' : 'in_stock',
        expiryDate: item.expiryDate,
        storageLocation: item.storageLocation,
      })),
      lowStockRows: lowStockRows.map((item) => ({
        _id: item._id,
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        unit: item.unit,
        minStock: item.minStock,
        reorderQuantity: item.reorderQuantity,
        reorderValue: roundMoney((item.reorderQuantity || 0) * (item.price || 0)),
        vendorName: item.vendor?.name || item.supplier || '-',
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get order operations report
 * @route   GET /api/reports/orders
 * @access  Owner, Manager
 */
const getOrderReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const orderMatch = { ...branchQuery, ...getDateMatch('date', range) };
    const [statusRows, paymentStatusRows, paymentMethodRows, monthlyRows, syncRows, recentOrders] = await Promise.all([
      Order.aggregate([
        { $match: orderMatch },
        { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$total' } } },
        { $sort: { count: -1 } },
      ]),
      Order.aggregate([
        { $match: orderMatch },
        { $group: { _id: '$paymentStatus', count: { $sum: 1 }, amount: { $sum: '$total' } } },
        { $sort: { count: -1 } },
      ]),
      Order.aggregate([
        { $match: orderMatch },
        { $group: { _id: '$paymentMethod', count: { $sum: 1 }, amount: { $sum: '$total' } } },
        { $sort: { count: -1 } },
      ]),
      Order.aggregate([
        { $match: orderMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
            orders: { $sum: 1 },
            salesValue: { $sum: '$total' },
            delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
            cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: orderMatch },
        {
          $lookup: {
            from: 'payments',
            localField: '_id',
            foreignField: 'order',
            as: 'payments',
          },
        },
        {
          $lookup: {
            from: 'deliveries',
            localField: '_id',
            foreignField: 'order',
            as: 'deliveries',
          },
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            salesValue: { $sum: '$total' },
            missingPaymentRecords: { $sum: { $cond: [{ $eq: [{ $size: '$payments' }, 0] }, 1, 0] } },
            missingDeliveryRecords: { $sum: { $cond: [{ $eq: [{ $size: '$deliveries' }, 0] }, 1, 0] } },
          },
        },
      ]),
      Order.find(orderMatch)
        .populate('branch', 'name location')
        .sort({ date: -1 })
        .limit(25),
    ]);

    const orderIds = recentOrders.map((order) => order._id);
    const [payments, deliveries] = await Promise.all([
      Payment.find({ order: { $in: orderIds } }).select('order method status amount transactionRef receipt paymentDate verifiedAt').sort({ paymentDate: -1 }),
      Delivery.find({ order: { $in: orderIds } }).select('order status riderName riderPhone vehicleNumber estimatedDelivery deliveredAt failedReason').sort({ createdAt: -1 }),
    ]);
    const paymentMap = new Map(payments.map((payment) => [String(payment.order), payment]));
    const deliveryMap = new Map(deliveries.map((delivery) => [String(delivery.order), delivery]));
    const syncSummary = syncRows[0] || {};
    const totalOrders = syncSummary.totalOrders || 0;
    const deliveredCount = statusRows.find((row) => row._id === 'delivered')?.count || 0;
    const cancelledCount = statusRows.find((row) => row._id === 'cancelled')?.count || 0;

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: false,
      },
      summary: {
        totalOrders,
        orderValue: roundMoney(syncSummary.salesValue || 0),
        salesValue: roundMoney(syncSummary.salesValue || 0),
        deliveredOrders: deliveredCount,
        pendingOrders: statusRows.filter((row) => ['pending', 'confirmed', 'processing', 'shipped'].includes(row._id)).reduce((sum, row) => sum + (row.count || 0), 0),
        cancelledOrders: cancelledCount,
        completionRate: totalOrders ? roundPercent((deliveredCount / totalOrders) * 100) : 0,
        missingPaymentRecords: syncSummary.missingPaymentRecords || 0,
        missingDeliveryRecords: syncSummary.missingDeliveryRecords || 0,
      },
      statusRows: statusRows.map((row) => ({
        status: row._id || 'pending',
        label: titleCase(row._id || 'pending'),
        count: row.count || 0,
        amount: roundMoney(row.amount),
      })),
      paymentStatusRows: paymentStatusRows.map((row) => ({
        status: row._id || 'pending',
        label: titleCase(row._id || 'pending'),
        count: row.count || 0,
        amount: roundMoney(row.amount),
      })),
      paymentMethodRows: paymentMethodRows.map((row) => ({
        method: row._id || 'cod',
        label: titleCase(row._id || 'cod'),
        count: row.count || 0,
        amount: roundMoney(row.amount),
      })),
      monthlyData: monthlyRows.map((row) => ({
        key: row._id,
        month: monthLabel(row._id),
        orders: row.orders || 0,
        salesValue: roundMoney(row.salesValue),
        delivered: row.delivered || 0,
        cancelled: row.cancelled || 0,
      })),
      recentOrders: recentOrders.map((order) => {
        const payment = paymentMap.get(String(order._id));
        const delivery = deliveryMap.get(String(order._id));
        return {
          _id: order._id,
          customer: order.customer,
          date: order.date,
          total: roundMoney(order.total),
          orderStatus: order.status,
          paymentMethod: order.paymentMethod,
          paymentStatus: payment?.status || order.paymentStatus,
          deliveryStatus: delivery?.status || 'not_created',
          riderName: delivery?.riderName || '',
          riderPhone: delivery?.riderPhone || '',
          vehicleNumber: delivery?.vehicleNumber || '',
          estimatedDelivery: delivery?.estimatedDelivery,
          branchName: order.branch?.name || '-',
        };
      }),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get payment review and collection report
 * @route   GET /api/reports/payments
 * @access  Owner, Manager
 */
const getPaymentReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const paymentMatch = { ...branchQuery, ...getDateMatch('paymentDate', range) };
    const [statusRows, methodRows, monthlyRows, pendingBankCount, reviewNeededCount, overdueCodRows, recentPayments] = await Promise.all([
      Payment.aggregate([
        { $match: paymentMatch },
        { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
        { $sort: { amount: -1 } },
      ]),
      Payment.aggregate([
        { $match: paymentMatch },
        { $group: { _id: '$method', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
        { $sort: { amount: -1 } },
      ]),
      Payment.aggregate([
        { $match: paymentMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$paymentDate' } },
            totalAmount: { $sum: '$amount' },
            completedAmount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$amount', 0] } },
            pendingAmount: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] } },
            failedAmount: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, '$amount', 0] } },
            records: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Payment.countDocuments({ method: 'bank_transfer', status: 'pending', ...paymentMatch }),
      Payment.countDocuments({ ...bankTransfersNeedingReviewQuery, ...paymentMatch }),
      Payment.aggregate([
        { $match: { method: 'cod', status: 'pending', ...paymentMatch } },
        {
          $lookup: {
            from: 'orders',
            localField: 'order',
            foreignField: '_id',
            as: 'order',
          },
        },
        { $unwind: '$order' },
        { $match: { 'order.status': 'delivered' } },
        { $group: { _id: null, amount: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Payment.find(paymentMatch)
        .populate('order', 'customer total status date paymentMethod paymentStatus')
        .populate('verifiedBy', 'name email')
        .sort({ paymentDate: -1 })
        .limit(25),
    ]);

    const statusMap = new Map(statusRows.map((row) => [row._id || 'pending', row]));
    const totalAmount = statusRows.reduce((sum, row) => sum + (row.amount || 0), 0);
    const completedAmount = statusMap.get('completed')?.amount || 0;
    const pendingAmount = statusMap.get('pending')?.amount || 0;
    const overdueCod = overdueCodRows[0] || {};

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: false,
      },
      summary: {
        totalAmount: roundMoney(totalAmount),
        completedAmount: roundMoney(completedAmount),
        pendingAmount: roundMoney(pendingAmount),
        failedAmount: roundMoney(statusMap.get('failed')?.amount || 0),
        refundedAmount: roundMoney(statusMap.get('refunded')?.amount || 0),
        collectionRate: totalAmount ? roundPercent((completedAmount / totalAmount) * 100) : 0,
        pendingBankTransfers: pendingBankCount || 0,
        bankTransfersReviewNeeded: reviewNeededCount || 0,
        bankTransfersMissingReceipt: Math.max((pendingBankCount || 0) - (reviewNeededCount || 0), 0),
        deliveredCodPending: overdueCod.count || 0,
        deliveredCodPendingAmount: roundMoney(overdueCod.amount || 0),
      },
      statusRows: statusRows.map((row) => ({
        status: row._id || 'pending',
        label: titleCase(row._id || 'pending'),
        count: row.count || 0,
        amount: roundMoney(row.amount),
      })),
      methodRows: methodRows.map((row) => ({
        method: row._id || 'cod',
        label: titleCase(row._id || 'cod'),
        count: row.count || 0,
        amount: roundMoney(row.amount),
      })),
      monthlyData: monthlyRows.map((row) => ({
        key: row._id,
        month: monthLabel(row._id),
        totalAmount: roundMoney(row.totalAmount),
        completedAmount: roundMoney(row.completedAmount),
        pendingAmount: roundMoney(row.pendingAmount),
        failedAmount: roundMoney(row.failedAmount),
        records: row.records || 0,
      })),
      recentPayments: recentPayments.map((payment) => ({
        _id: payment._id,
        order: payment.order?._id,
        customer: payment.order?.customer || '-',
        orderStatus: payment.order?.status || '-',
        amount: roundMoney(payment.amount),
        method: payment.method,
        status: payment.status,
        transactionRef: payment.transactionRef || '',
        paymentDate: payment.paymentDate,
        verifiedBy: payment.verifiedBy?.name || '',
        verifiedAt: payment.verifiedAt,
        hasReceipt: Boolean(payment.receipt?.secureUrl || payment.receipt?.dataUrl || payment.receipt?.uploadedAt),
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get delivery performance report
 * @route   GET /api/reports/deliveries
 * @access  Owner, Manager
 */
const getDeliveryReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const deliveryMatch = { ...branchQuery, ...getDateMatch('createdAt', range) };
    const now = new Date();
    const [statusRows, riderRows, monthlyRows, lateRows, recentDeliveries] = await Promise.all([
      Delivery.aggregate([
        { $match: deliveryMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Delivery.aggregate([
        { $match: { ...deliveryMatch, riderName: { $exists: true, $ne: '' } } },
        {
          $group: {
            _id: '$riderName',
            riderPhone: { $first: '$riderPhone' },
            vehicleNumber: { $first: '$vehicleNumber' },
            deliveries: { $sum: 1 },
            delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
            failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
          },
        },
        { $sort: { delivered: -1, deliveries: -1 } },
        { $limit: 25 },
      ]),
      Delivery.aggregate([
        { $match: deliveryMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            deliveries: { $sum: 1 },
            delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
            failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
            active: { $sum: { $cond: [{ $in: ['$status', ['pending', 'assigned', 'picked_up', 'dispatched', 'in_transit']] }, 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Delivery.aggregate([
        {
          $match: {
            ...deliveryMatch,
            estimatedDelivery: { $lt: now },
            status: { $nin: ['delivered', 'failed', 'canceled'] },
          },
        },
        { $group: { _id: null, count: { $sum: 1 } } },
      ]),
      Delivery.find(deliveryMatch)
        .populate('order', 'customer total status date paymentStatus')
        .populate('branch', 'name location')
        .sort({ createdAt: -1 })
        .limit(30),
    ]);

    const totalDeliveries = statusRows.reduce((sum, row) => sum + (row.count || 0), 0);
    const deliveredCount = statusRows.find((row) => row._id === 'delivered')?.count || 0;
    const failedCount = statusRows.find((row) => row._id === 'failed')?.count || 0;
    const activeCount = statusRows
      .filter((row) => ['pending', 'assigned', 'picked_up', 'dispatched', 'in_transit'].includes(row._id))
      .reduce((sum, row) => sum + (row.count || 0), 0);

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: false,
      },
      summary: {
        totalDeliveries,
        deliveredDeliveries: deliveredCount,
        activeDeliveries: activeCount,
        failedDeliveries: failedCount,
        lateDeliveries: lateRows[0]?.count || 0,
        deliveryRate: totalDeliveries ? roundPercent((deliveredCount / totalDeliveries) * 100) : 0,
      },
      statusRows: statusRows.map((row) => ({
        status: row._id || 'pending',
        label: titleCase(row._id || 'pending'),
        count: row.count || 0,
        share: totalDeliveries ? roundPercent(((row.count || 0) / totalDeliveries) * 100) : 0,
      })),
      riderRows: riderRows.map((row) => ({
        riderName: row._id,
        riderPhone: row.riderPhone || '',
        vehicleNumber: row.vehicleNumber || '',
        deliveries: row.deliveries || 0,
        delivered: row.delivered || 0,
        failed: row.failed || 0,
        successRate: row.deliveries ? roundPercent(((row.delivered || 0) / row.deliveries) * 100) : 0,
      })),
      monthlyData: monthlyRows.map((row) => ({
        key: row._id,
        month: monthLabel(row._id),
        deliveries: row.deliveries || 0,
        delivered: row.delivered || 0,
        failed: row.failed || 0,
        active: row.active || 0,
      })),
      recentDeliveries: recentDeliveries.map((delivery) => ({
        _id: delivery._id,
        order: delivery.order?._id,
        customer: delivery.order?.customer || '-',
        orderStatus: delivery.order?.status || '-',
        paymentStatus: delivery.order?.paymentStatus || '-',
        branchName: delivery.branch?.name || '-',
        status: delivery.status,
        riderName: delivery.riderName || '',
        riderPhone: delivery.riderPhone || '',
        vehicleNumber: delivery.vehicleNumber || '',
        estimatedDelivery: delivery.estimatedDelivery,
        deliveredAt: delivery.deliveredAt,
        failedReason: delivery.failedReason || '',
        isLate: Boolean(delivery.estimatedDelivery && delivery.estimatedDelivery < now && !['delivered', 'failed', 'canceled'].includes(delivery.status)),
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get milk production report
 * @route   GET /api/reports/milk-production
 * @access  Owner
 */
const getMilkProductionReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const milkMatch = getDateMatch('date', range);
    const managerBranchId = req.user?.role === 'manager' ? getUserBranchId(req) : null;
    const milkBranchStage = managerBranchId ? [{ $match: { 'animal.branch': managerBranchId } }] : [];
    const daysInRange = Math.max(1, Math.ceil((range.end - range.start) / (1000 * 60 * 60 * 24)));
    const [
      dailyData,
      monthlyData,
      summaryRows,
      shiftRows,
      qualityRows,
      topProducers,
    ] = await Promise.all([
      MilkRecord.aggregate([
        { $match: milkMatch },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            liters: { $sum: '$quantity' },
            records: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      MilkRecord.aggregate([
        { $match: milkMatch },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
            liters: { $sum: '$quantity' },
            records: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      MilkRecord.aggregate([
        { $match: milkMatch },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $group: {
            _id: null,
            totalLiters: { $sum: '$quantity' },
            recordCount: { $sum: 1 },
            producingAnimals: { $addToSet: '$animalId' },
          },
        },
        {
          $project: {
            _id: 0,
            totalLiters: 1,
            recordCount: 1,
            producingAnimalCount: { $size: '$producingAnimals' },
          },
        },
      ]),
      MilkRecord.aggregate([
        { $match: milkMatch },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $group: {
            _id: '$shift',
            liters: { $sum: '$quantity' },
            records: { $sum: 1 },
          },
        },
        { $sort: { liters: -1 } },
      ]),
      MilkRecord.aggregate([
        { $match: milkMatch },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $group: {
            _id: '$quality',
            liters: { $sum: '$quantity' },
            records: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      MilkRecord.aggregate([
        { $match: milkMatch },
        ...activeFemaleAnimalStages,
        ...milkBranchStage,
        {
          $group: {
            _id: {
              animalId: '$animalId',
              date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            },
            dailyTotal: { $sum: '$quantity' },
            records: { $sum: 1 },
            animal: { $first: '$animal' },
          },
        },
        {
          $group: {
            _id: '$_id.animalId',
            totalLiters: { $sum: '$dailyTotal' },
            avg: { $avg: '$dailyTotal' },
            productionDays: { $sum: 1 },
            records: { $sum: '$records' },
            animal: { $first: '$animal' },
          },
        },
        { $sort: { avg: -1, totalLiters: -1 } },
        { $limit: 10 },
        {
          $project: {
            _id: '$animal._id',
            animalId: '$animal._id',
            tag: '$animal.tag',
            name: '$animal.name',
            breed: '$animal.breed',
            gender: '$animal.gender',
            status: '$animal.status',
            totalLiters: { $round: ['$totalLiters', 1] },
            avg: { $round: ['$avg', 1] },
            productionDays: 1,
            records: 1,
          },
        },
      ]),
    ]);

    const summary = summaryRows[0] || {};
    const totalLiters = roundMoney(summary.totalLiters || 0);

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: false,
      },
      dailyData: dailyData.map((row) => ({
        key: row._id,
        date: new Date(`${row._id}T00:00:00.000Z`).toLocaleDateString('default', { month: 'short', day: 'numeric' }),
        liters: roundMoney(row.liters),
        records: row.records || 0,
      })),
      monthlyData: monthlyData.map((row) => ({
        key: row._id,
        month: monthLabel(row._id),
        liters: roundMoney(row.liters),
        records: row.records || 0,
      })),
      shiftRows: shiftRows.map((row) => ({
        shift: row._id || 'unknown',
        label: titleCase(row._id || 'unknown'),
        liters: roundMoney(row.liters),
        records: row.records || 0,
      })),
      qualityRows: qualityRows.map((row) => ({
        quality: row._id || 'unknown',
        label: `Grade ${row._id || '-'}`,
        liters: roundMoney(row.liters),
        records: row.records || 0,
      })),
      topProducers,
      totalLiters,
      avgDaily: roundMoney(totalLiters / daysInRange),
      recordCount: summary.recordCount || 0,
      producingAnimalCount: summary.producingAnimalCount || 0,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get profit/loss report
 * @route   GET /api/reports/profit-loss
 * @access  Owner
 */
const getProfitLossReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const [salesRows, expenseRows] = await Promise.all([
      range.isFuture ? buildSalesForecastRows(range, branchQuery) : buildSalesRows(range, branchQuery),
      range.isFuture ? buildExpenseForecastRows(range, branchQuery) : buildExpenseRows(range, branchQuery),
    ]);
    const monthlyData = mergeFinancialRows(salesRows, expenseRows);
    const totals = summarizeRows(monthlyData, [
      'sales',
      'received',
      'due',
      'expenses',
      'expensePaid',
      'expenseDue',
      'profit',
      'cashResult',
    ]);

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: range.isFuture,
      },
      monthlyData,
      totalRevenue: totals.sales || 0,
      totalReceived: totals.received || 0,
      totalDue: totals.due || 0,
      totalExpenses: totals.expenses || 0,
      totalExpensesPaid: totals.expensePaid || 0,
      totalExpensesDue: totals.expenseDue || 0,
      netProfit: totals.profit || 0,
      cashResult: totals.cashResult || 0,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get financial report (revenue, expenses, profit)
 * @route   GET /api/reports/financial
 * @access  Owner
 */
const getFinancialReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const [salesRows, expenseRows] = await Promise.all([
      range.isFuture ? buildSalesForecastRows(range, branchQuery) : buildSalesRows(range, branchQuery),
      range.isFuture ? buildExpenseForecastRows(range, branchQuery) : buildExpenseRows(range, branchQuery),
    ]);
    const monthlyData = mergeFinancialRows(salesRows, expenseRows);
    const totals = summarizeRows(monthlyData, [
      'sales',
      'received',
      'due',
      'expenses',
      'expensePaid',
      'expenseDue',
      'profit',
      'cashResult',
    ]);

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: range.isFuture,
      },
      monthlyData,
      totalRevenue: totals.sales || 0,
      totalReceived: totals.received || 0,
      totalDue: totals.due || 0,
      totalExpenses: totals.expenses || 0,
      totalExpensesPaid: totals.expensePaid || 0,
      totalExpensesDue: totals.expenseDue || 0,
      profit: totals.profit || 0,
      cashResult: totals.cashResult || 0,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get branch-wise report
 * @route   GET /api/reports/branches
 * @access  Owner, Manager
 */
const getBranchReport = async (req, res, next) => {
  try {
    const userBranchId = req.user?.branch?._id || req.user?.branch;
    const branchQuery = req.user?.role === 'manager'
      ? (userBranchId ? { _id: userBranchId } : { _id: null })
      : {};

    const branches = await Branch.find(branchQuery)
      .select('name location contactNumber manager isActive createdAt')
      .populate('manager', 'name email role status')
      .sort({ isActive: -1, createdAt: -1 });

    const branchIds = branches.map((branch) => branch._id);
    if (branchIds.length === 0) {
      return res.json({
        summary: {
          totalBranches: 0,
          activeBranches: 0,
          totalRevenue: 0,
          totalExpenses: 0,
          netProfit: 0,
          inventoryValue: 0,
          totalAnimals: 0,
          activeAnimals: 0,
          pendingOrders: 0,
          lowStockItems: 0,
        },
        branches: [],
      });
    }

    const tenDaysAgo = new Date();
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
    tenDaysAgo.setHours(0, 0, 0, 0);

    const [
      animalStats,
      inventoryStats,
      orderStats,
      paymentStats,
      animalSaleStats,
      expenseStats,
      salaryStats,
      employeeStats,
      deliveryStats,
      productStats,
      milkStats,
    ] = await Promise.all([
      Animal.aggregate([
        { $match: { branch: { $in: branchIds } } },
        {
          $group: {
            _id: '$branch',
            totalAnimals: { $sum: 1 },
            activeAnimals: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
            soldAnimals: { $sum: { $cond: [{ $eq: ['$status', 'sold'] }, 1, 0] } },
            deceasedAnimals: { $sum: { $cond: [{ $eq: ['$status', 'deceased'] }, 1, 0] } },
            femaleAnimals: { $sum: { $cond: [{ $eq: ['$gender', 'Female'] }, 1, 0] } },
            sickAnimals: { $sum: { $cond: [{ $in: ['$healthStatus', ['sick', 'critical']] }, 1, 0] } },
          },
        },
      ]),
      Inventory.aggregate([
        { $match: { branch: { $in: branchIds } } },
        {
          $group: {
            _id: '$branch',
            inventoryItems: { $sum: 1 },
            inventoryValue: {
              $sum: {
                $multiply: [
                  { $ifNull: ['$quantity', 0] },
                  { $ifNull: ['$price', 0] },
                ],
              },
            },
            lowStockItems: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$minStock', 0] }, { $lte: ['$quantity', '$minStock'] }] },
                  1,
                  0,
                ],
              },
            },
            outOfStockItems: { $sum: { $cond: [{ $lte: ['$quantity', 0] }, 1, 0] } },
          },
        },
      ]),
      Order.aggregate([
        { $match: { branch: { $in: branchIds } } },
        {
          $group: {
            _id: { branch: '$branch', status: '$status' },
            count: { $sum: 1 },
            total: { $sum: '$total' },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { branch: { $in: branchIds }, order: { $ne: null } } },
        {
          $lookup: {
            from: 'orders',
            localField: 'order',
            foreignField: '_id',
            as: 'order',
          },
        },
        { $unwind: '$order' },
        { $match: { 'order.status': 'delivered' } },
        {
          $group: {
            _id: '$branch',
            received: {
              $sum: {
                $cond: [{ $eq: ['$status', 'completed'] }, '$amount', 0],
              },
            },
            pending: {
              $sum: {
                $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0],
              },
            },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: { branch: { $in: branchIds }, type: 'sale' } },
        {
          $group: {
            _id: '$branch',
            animalSales: { $sum: 1 },
            animalRevenue: { $sum: '$price' },
            received: { $sum: { $ifNull: ['$amountPaid', '$price'] } },
            due: { $sum: { $ifNull: ['$balanceDue', 0] } },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { branch: { $in: branchIds } } },
        {
          $group: {
            _id: '$branch',
            operationalExpenses: { $sum: '$amount' },
            expensePaid: { $sum: { $ifNull: ['$amountPaid', '$amount'] } },
            expenseDue: { $sum: { $ifNull: ['$balanceDue', 0] } },
          },
        },
      ]),
      Salary.aggregate([
        { $match: { branch: { $in: branchIds } } },
        {
          $group: {
            _id: '$branch',
            salaryExpenses: { $sum: '$amount' },
            unpaidSalaries: {
              $sum: {
                $cond: [
                  { $eq: ['$status', 'paid'] },
                  0,
                  { $ifNull: ['$balanceDue', '$amount'] },
                ],
              },
            },
            salaryRecords: { $sum: 1 },
          },
        },
      ]),
      Employee.aggregate([
        { $match: { branch: { $in: branchIds } } },
        {
          $group: {
            _id: '$branch',
            employees: { $sum: 1 },
            activeEmployees: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
          },
        },
      ]),
      Delivery.aggregate([
        { $match: { branch: { $in: branchIds } } },
        {
          $group: {
            _id: { branch: '$branch', status: '$status' },
            count: { $sum: 1 },
          },
        },
      ]),
      Product.aggregate([
        { $match: { branch: { $in: branchIds } } },
        {
          $group: {
            _id: '$branch',
            products: { $sum: 1 },
            availableProducts: { $sum: { $cond: ['$isAvailable', 1, 0] } },
            productStock: { $sum: { $ifNull: ['$stock', 0] } },
          },
        },
      ]),
      MilkRecord.aggregate([
        { $match: { date: { $gte: tenDaysAgo } } },
        ...activeFemaleAnimalStages,
        { $match: { 'animal.branch': { $in: branchIds } } },
        {
          $group: {
            _id: '$animal.branch',
            last10DaysMilk: { $sum: '$quantity' },
          },
        },
      ]),
    ]);

    const toMap = (rows) => {
      const map = {};
      rows.forEach((row) => {
        if (row._id) map[row._id.toString()] = row;
      });
      return map;
    };

    const orderMap = {};
    orderStats.forEach((row) => {
      const branchId = row._id?.branch?.toString();
      if (!branchId) return;

      orderMap[branchId] ||= {
        totalOrders: 0,
        pendingOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        orderRevenue: 0,
      };

      orderMap[branchId].totalOrders += row.count || 0;
      if (row._id.status === 'pending') orderMap[branchId].pendingOrders += row.count || 0;
      if (row._id.status === 'delivered') {
        orderMap[branchId].deliveredOrders += row.count || 0;
        orderMap[branchId].orderRevenue += row.total || 0;
      }
      if (row._id.status === 'cancelled') orderMap[branchId].cancelledOrders += row.count || 0;
    });

    const deliveryMap = {};
    deliveryStats.forEach((row) => {
      const branchId = row._id?.branch?.toString();
      if (!branchId) return;

      deliveryMap[branchId] ||= {
        deliveries: 0,
        activeDeliveries: 0,
        deliveredDeliveries: 0,
        failedDeliveries: 0,
      };

      deliveryMap[branchId].deliveries += row.count || 0;
      if (['pending', 'assigned', 'picked_up', 'dispatched', 'in_transit'].includes(row._id.status)) {
        deliveryMap[branchId].activeDeliveries += row.count || 0;
      }
      if (row._id.status === 'delivered') deliveryMap[branchId].deliveredDeliveries += row.count || 0;
      if (['failed', 'canceled'].includes(row._id.status)) deliveryMap[branchId].failedDeliveries += row.count || 0;
    });

    const maps = {
      animals: toMap(animalStats),
      inventory: toMap(inventoryStats),
      payments: toMap(paymentStats),
      animalSales: toMap(animalSaleStats),
      expenses: toMap(expenseStats),
      salaries: toMap(salaryStats),
      employees: toMap(employeeStats),
      products: toMap(productStats),
      milk: toMap(milkStats),
    };

    const branchData = branches.map((branch) => {
      const id = branch._id.toString();
      const animals = maps.animals[id] || {};
      const inventory = maps.inventory[id] || {};
      const orders = orderMap[id] || {};
      const payments = maps.payments[id] || {};
      const animalSales = maps.animalSales[id] || {};
      const expenses = maps.expenses[id] || {};
      const salaries = maps.salaries[id] || {};
      const employees = maps.employees[id] || {};
      const deliveries = deliveryMap[id] || {};
      const products = maps.products[id] || {};
      const milk = maps.milk[id] || {};

      const orderRevenue = orders.orderRevenue || 0;
      const orderReceived = payments.received || 0;
      const orderDue = Math.max(orderRevenue - orderReceived, 0);
      const animalRevenue = animalSales.animalRevenue || 0;
      const totalRevenue = orderRevenue + animalRevenue;
      const operationalExpenses = expenses.operationalExpenses || 0;
      const salaryExpenses = salaries.salaryExpenses || 0;
      const totalExpenses = operationalExpenses + salaryExpenses;
      const netProfit = totalRevenue - totalExpenses;

      return {
        _id: branch._id,
        name: branch.name,
        location: branch.location,
        contactNumber: branch.contactNumber,
        isActive: branch.isActive,
        manager: branch.manager,
        totalAnimals: animals.totalAnimals || 0,
        activeAnimals: animals.activeAnimals || 0,
        soldAnimals: animals.soldAnimals || 0,
        deceasedAnimals: animals.deceasedAnimals || 0,
        femaleAnimals: animals.femaleAnimals || 0,
        sickAnimals: animals.sickAnimals || 0,
        inventoryItems: inventory.inventoryItems || 0,
        inventoryValue: inventory.inventoryValue || 0,
        lowStockItems: inventory.lowStockItems || 0,
        outOfStockItems: inventory.outOfStockItems || 0,
        totalOrders: orders.totalOrders || 0,
        pendingOrders: orders.pendingOrders || 0,
        deliveredOrders: orders.deliveredOrders || 0,
        cancelledOrders: orders.cancelledOrders || 0,
        animalSales: animalSales.animalSales || 0,
        orderRevenue,
        animalRevenue,
        totalRevenue,
        salesReceived: orderReceived + (animalSales.received || 0),
        salesDue: orderDue + (animalSales.due || 0),
        operationalExpenses,
        salaryExpenses,
        totalExpenses,
        expensePaid: (expenses.expensePaid || 0) + salaryExpenses - (salaries.unpaidSalaries || 0),
        expenseDue: (expenses.expenseDue || 0) + (salaries.unpaidSalaries || 0),
        netProfit,
        employees: employees.employees || 0,
        activeEmployees: employees.activeEmployees || 0,
        deliveries: deliveries.deliveries || 0,
        activeDeliveries: deliveries.activeDeliveries || 0,
        deliveredDeliveries: deliveries.deliveredDeliveries || 0,
        failedDeliveries: deliveries.failedDeliveries || 0,
        products: products.products || 0,
        availableProducts: products.availableProducts || 0,
        productStock: products.productStock || 0,
        last10DaysMilk: milk.last10DaysMilk || 0,
      };
    });

    const summary = branchData.reduce((acc, branch) => ({
      totalBranches: acc.totalBranches + 1,
      activeBranches: acc.activeBranches + (branch.isActive ? 1 : 0),
      totalRevenue: acc.totalRevenue + branch.totalRevenue,
      salesReceived: acc.salesReceived + branch.salesReceived,
      salesDue: acc.salesDue + branch.salesDue,
      totalExpenses: acc.totalExpenses + branch.totalExpenses,
      expensePaid: acc.expensePaid + branch.expensePaid,
      expenseDue: acc.expenseDue + branch.expenseDue,
      netProfit: acc.netProfit + branch.netProfit,
      inventoryValue: acc.inventoryValue + branch.inventoryValue,
      totalAnimals: acc.totalAnimals + branch.totalAnimals,
      activeAnimals: acc.activeAnimals + branch.activeAnimals,
      pendingOrders: acc.pendingOrders + branch.pendingOrders,
      lowStockItems: acc.lowStockItems + branch.lowStockItems,
    }), {
      totalBranches: 0,
      activeBranches: 0,
      totalRevenue: 0,
      salesReceived: 0,
      salesDue: 0,
      totalExpenses: 0,
      expensePaid: 0,
      expenseDue: 0,
      netProfit: 0,
      inventoryValue: 0,
      totalAnimals: 0,
      activeAnimals: 0,
      pendingOrders: 0,
      lowStockItems: 0,
    });

    res.json({ summary, branches: branchData });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get salary report
 * @route   GET /api/reports/salaries
 * @access  Owner
 */
const getSalaryReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const salaryKeys = getSalaryMonthKeysInRange(range);
    const monthlyMap = new Map(salaryKeys.map(({ key }) => [key, {
      key,
      month: `${monthLabel(key)}${range.isFuture ? ' Forecast' : ''}`,
      grossAmount: 0,
      advanceDeduction: 0,
      netPayable: 0,
      amountPaid: 0,
      balanceDue: 0,
      records: 0,
      forecast: Boolean(range.isFuture),
    }]));

    if (range.isFuture) {
      const [activePayroll] = await Employee.aggregate([
        { $match: { status: 'active', ...branchQuery } },
        {
          $group: {
            _id: null,
            employeeCount: { $sum: 1 },
            monthlyPayroll: { $sum: { $ifNull: ['$salary', 0] } },
          },
        },
      ]);

      salaryKeys.forEach(({ key }) => {
        const row = monthlyMap.get(key);
        row.grossAmount = roundMoney(activePayroll?.monthlyPayroll || 0);
        row.netPayable = row.grossAmount;
        row.balanceDue = row.grossAmount;
        row.records = activePayroll?.employeeCount || 0;
      });

      const monthlyData = Array.from(monthlyMap.values());
      const totals = summarizeRows(monthlyData, ['grossAmount', 'advanceDeduction', 'netPayable', 'amountPaid', 'balanceDue']);

      res.json({
        period: {
          key: range.period,
          label: range.label,
          from: range.start,
          to: range.end,
          isForecast: true,
        },
        monthlyData,
        statusRows: [{ status: 'forecast', label: 'Forecast', count: activePayroll?.employeeCount || 0, amount: totals.netPayable || 0 }],
        employeeRows: [],
        openAdvanceRows: [],
        totalRecords: monthlyData.reduce((sum, row) => sum + row.records, 0),
        totalGross: totals.grossAmount || 0,
        totalAdvanceDeduction: 0,
        totalNetPayable: totals.netPayable || 0,
        totalPaid: 0,
        totalDue: totals.balanceDue || 0,
        openAdvanceTotal: 0,
        openAdvanceCount: 0,
        advanceIssuedTotal: 0,
        paid: { count: 0, amount: 0 },
        unpaid: { count: activePayroll?.employeeCount || 0, amount: totals.balanceDue || 0 },
      });
      return;
    }

    const salaryMatch = { ...branchQuery, ...getSalaryMatchForRange(range) };
    const [
      monthlyRows,
      statusRows,
      employeeRowsRaw,
      openAdvanceRowsRaw,
      openAdvanceSummaryRows,
      advanceIssuedRows,
      totalRecords,
    ] = await Promise.all([
      Salary.aggregate([
        { $match: salaryMatch },
        {
          $group: {
            _id: { year: '$year', month: '$month' },
            grossAmount: { $sum: { $ifNull: ['$amount', 0] } },
            advanceDeduction: { $sum: { $ifNull: ['$advanceDeduction', 0] } },
            netPayable: { $sum: { $ifNull: ['$netPayable', 0] } },
            amountPaid: { $sum: { $ifNull: ['$amountPaid', 0] } },
            balanceDue: { $sum: { $ifNull: ['$balanceDue', 0] } },
            records: { $sum: 1 },
          },
        },
      ]),
      Salary.aggregate([
        { $match: salaryMatch },
        {
          $group: {
            _id: '$status',
            amount: { $sum: { $ifNull: ['$netPayable', '$amount'] } },
            paid: { $sum: { $ifNull: ['$amountPaid', 0] } },
            due: { $sum: { $ifNull: ['$balanceDue', 0] } },
            count: { $sum: 1 },
          },
        },
        { $sort: { due: -1, amount: -1 } },
      ]),
      Salary.aggregate([
        { $match: salaryMatch },
        {
          $group: {
            _id: { employee: '$employee', employeeName: '$employeeName' },
            grossAmount: { $sum: { $ifNull: ['$amount', 0] } },
            advanceDeduction: { $sum: { $ifNull: ['$advanceDeduction', 0] } },
            netPayable: { $sum: { $ifNull: ['$netPayable', 0] } },
            amountPaid: { $sum: { $ifNull: ['$amountPaid', 0] } },
            balanceDue: { $sum: { $ifNull: ['$balanceDue', 0] } },
            records: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'employees',
            localField: '_id.employee',
            foreignField: '_id',
            as: 'employee',
          },
        },
        { $unwind: { path: '$employee', preserveNullAndEmptyArrays: true } },
        { $sort: { balanceDue: -1, netPayable: -1 } },
        { $limit: 50 },
      ]),
      SalaryAdvance.aggregate([
        { $match: { ...branchQuery, status: { $in: ['open', 'partial'] }, remainingAmount: { $gt: 0 } } },
        {
          $lookup: {
            from: 'employees',
            localField: 'employee',
            foreignField: '_id',
            as: 'employeeDetails',
          },
        },
        { $unwind: { path: '$employeeDetails', preserveNullAndEmptyArrays: true } },
        { $sort: { remainingAmount: -1, date: -1 } },
        { $limit: 25 },
      ]),
      SalaryAdvance.aggregate([
        { $match: { ...branchQuery, status: { $in: ['open', 'partial'] }, remainingAmount: { $gt: 0 } } },
        { $group: { _id: null, remainingAmount: { $sum: { $ifNull: ['$remainingAmount', 0] } }, count: { $sum: 1 } } },
      ]),
      SalaryAdvance.aggregate([
        { $match: { ...branchQuery, status: { $ne: 'cancelled' }, ...getDateMatch('date', range) } },
        { $group: { _id: null, amount: { $sum: { $ifNull: ['$amount', 0] } }, count: { $sum: 1 } } },
      ]),
      Salary.countDocuments(salaryMatch),
    ]);

    monthlyRows.forEach((row) => {
      const monthNumber = salaryMonthIndex.get(row._id.month);
      if (!monthNumber) return;
      const key = `${row._id.year}-${String(monthNumber).padStart(2, '0')}`;
      if (!monthlyMap.has(key)) return;
      monthlyMap.set(key, {
        key,
        month: monthLabel(key),
        grossAmount: roundMoney(row.grossAmount),
        advanceDeduction: roundMoney(row.advanceDeduction),
        netPayable: roundMoney(row.netPayable),
        amountPaid: roundMoney(row.amountPaid),
        balanceDue: roundMoney(row.balanceDue),
        records: row.records || 0,
        forecast: false,
      });
    });

    const monthlyData = Array.from(monthlyMap.values());
    const totals = summarizeRows(monthlyData, ['grossAmount', 'advanceDeduction', 'netPayable', 'amountPaid', 'balanceDue']);
    const openAdvanceRows = openAdvanceRowsRaw.map((advance) => ({
      _id: advance._id,
      employee: advance.employee,
      employeeName: advance.employeeDetails?.name || advance.employeeName || 'Employee',
      department: advance.employeeDetails?.department || '',
      position: advance.employeeDetails?.position || '',
      date: advance.date,
      amount: roundMoney(advance.amount),
      appliedAmount: roundMoney(advance.appliedAmount),
      remainingAmount: roundMoney(advance.remainingAmount),
      status: advance.status,
      reason: advance.reason || '',
    }));
    const openAdvanceSummary = openAdvanceSummaryRows[0] || {};
    const openAdvanceTotal = roundMoney(openAdvanceSummary.remainingAmount || 0);
    const formattedStatusRows = statusRows.map((row) => ({
      status: row._id || 'unpaid',
      label: titleCase(row._id || 'unpaid'),
      amount: roundMoney(row.amount),
      paid: roundMoney(row.paid),
      due: roundMoney(row.due),
      count: row.count || 0,
    }));
    const formattedEmployeeRows = employeeRowsRaw.map((row) => ({
      employee: row._id.employee,
      employeeName: row.employee?.name || row._id.employeeName || 'Employee',
      department: row.employee?.department || '',
      position: row.employee?.position || '',
      grossAmount: roundMoney(row.grossAmount),
      advanceDeduction: roundMoney(row.advanceDeduction),
      netPayable: roundMoney(row.netPayable),
      amountPaid: roundMoney(row.amountPaid),
      balanceDue: roundMoney(row.balanceDue),
      records: row.records || 0,
    }));

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: false,
      },
      monthlyData,
      statusRows: formattedStatusRows,
      employeeRows: formattedEmployeeRows,
      openAdvanceRows,
      totalRecords,
      totalGross: totals.grossAmount || 0,
      totalAdvanceDeduction: totals.advanceDeduction || 0,
      totalNetPayable: totals.netPayable || 0,
      totalPaid: totals.amountPaid || 0,
      totalDue: totals.balanceDue || 0,
      openAdvanceTotal,
      openAdvanceCount: openAdvanceSummary.count || 0,
      advanceIssuedTotal: roundMoney(advanceIssuedRows[0]?.amount || 0),
      advanceIssuedCount: advanceIssuedRows[0]?.count || 0,
      paid: {
        count: formattedStatusRows.find((row) => row.status === 'paid')?.count || 0,
        amount: totals.amountPaid || 0,
      },
      unpaid: {
        count: formattedStatusRows.filter((row) => row.status !== 'paid').reduce((sum, row) => sum + (row.count || 0), 0),
        amount: totals.balanceDue || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get attendance report
 * @route   GET /api/reports/attendance
 * @access  Owner
 */
const getAttendanceReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const attendanceMatch = { ...getScopedBranchQuery(req), ...getDateMatch('date', range) };
    const [statusCounts, employeeRowsRaw, totalRecords] = await Promise.all([
      Attendance.aggregate([
        { $match: attendanceMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Attendance.aggregate([
        { $match: attendanceMatch },
        {
          $group: {
            _id: { employee: '$employee', employeeName: '$employeeName' },
            present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
            leave: { $sum: { $cond: [{ $eq: ['$status', 'leave'] }, 1, 0] } },
            total: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'employees',
            localField: '_id.employee',
            foreignField: '_id',
            as: 'employee',
          },
        },
        { $unwind: { path: '$employee', preserveNullAndEmptyArrays: true } },
        { $sort: { absent: -1, leave: -1, present: -1 } },
        { $limit: 75 },
      ]),
      Attendance.countDocuments(attendanceMatch),
    ]);

    const counts = { present: 0, absent: 0, leave: 0 };
    statusCounts.forEach((s) => {
      if (counts.hasOwnProperty(s._id)) counts[s._id] = s.count;
    });
    const byStatus = Object.entries(counts).map(([status, count]) => ({
      status,
      label: titleCase(status),
      count,
      share: totalRecords ? roundPercent((count / totalRecords) * 100) : 0,
    }));
    const employeeRows = employeeRowsRaw.map((row) => ({
      employee: row._id.employee,
      employeeName: row.employee?.name || row._id.employeeName || 'Employee',
      department: row.employee?.department || '',
      position: row.employee?.position || '',
      present: row.present || 0,
      absent: row.absent || 0,
      leave: row.leave || 0,
      total: row.total || 0,
      attendanceRate: row.total ? roundPercent((row.present / row.total) * 100) : 0,
    }));

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: false,
      },
      totalRecords,
      present: counts.present,
      absent: counts.absent,
      leave: counts.leave,
      byStatus,
      employeeRows,
      averageAttendanceRate: totalRecords ? roundPercent((counts.present / totalRecords) * 100) : 0,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get employee workforce report
 * @route   GET /api/reports/employees
 * @access  Owner, Manager
 */
const getEmployeeReport = async (req, res, next) => {
  try {
    const range = getPeriodRange(req.query);
    const branchQuery = getScopedBranchQuery(req);
    const monthsInPeriod = getMonthKeysInRange(range).length || 1;
    const [
      statusRows,
      departmentRows,
      positionRows,
      joinedRows,
      recentEmployees,
      payrollRows,
    ] = await Promise.all([
      Employee.aggregate([
        { $match: branchQuery },
        { $group: { _id: '$status', count: { $sum: 1 }, monthlyPayroll: { $sum: { $ifNull: ['$salary', 0] } } } },
        { $sort: { count: -1 } },
      ]),
      Employee.aggregate([
        { $match: branchQuery },
        { $group: { _id: '$department', count: { $sum: 1 }, monthlyPayroll: { $sum: { $ifNull: ['$salary', 0] } } } },
        { $sort: { count: -1 } },
      ]),
      Employee.aggregate([
        { $match: branchQuery },
        { $group: { _id: '$position', count: { $sum: 1 }, monthlyPayroll: { $sum: { $ifNull: ['$salary', 0] } } } },
        { $sort: { count: -1 } },
      ]),
      Employee.aggregate([
        { $match: { ...branchQuery, ...getDateMatch('joiningDate', range) } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Employee.find(branchQuery)
        .sort({ joiningDate: -1 })
        .limit(12)
        .select('name phone position department salary joiningDate status'),
      Employee.aggregate([
        { $match: { status: 'active', ...branchQuery } },
        { $group: { _id: null, activeEmployees: { $sum: 1 }, monthlyPayroll: { $sum: { $ifNull: ['$salary', 0] } } } },
      ]),
    ]);

    const statusMap = new Map(statusRows.map((row) => [row._id || 'active', row]));
    const activePayroll = payrollRows[0] || {};
    const joinedThisPeriod = joinedRows.reduce((sum, row) => sum + (row.count || 0), 0);

    res.json({
      period: {
        key: range.period,
        label: range.label,
        from: range.start,
        to: range.end,
        isForecast: Boolean(range.isFuture),
      },
      summary: {
        totalEmployees: statusRows.reduce((sum, row) => sum + (row.count || 0), 0),
        activeEmployees: statusMap.get('active')?.count || 0,
        inactiveEmployees: statusMap.get('inactive')?.count || 0,
        terminatedEmployees: statusMap.get('terminated')?.count || 0,
        monthlyPayroll: roundMoney(activePayroll.monthlyPayroll || 0),
        payrollForPeriod: roundMoney((activePayroll.monthlyPayroll || 0) * monthsInPeriod),
        joinedThisPeriod,
      },
      statusRows: statusRows.map((row) => ({
        status: row._id || 'active',
        label: titleCase(row._id || 'active'),
        count: row.count || 0,
        monthlyPayroll: roundMoney(row.monthlyPayroll),
      })),
      departmentRows: departmentRows.map((row) => ({
        department: row._id || 'other',
        label: titleCase(row._id || 'other'),
        count: row.count || 0,
        monthlyPayroll: roundMoney(row.monthlyPayroll),
      })),
      positionRows: positionRows.map((row) => ({
        position: row._id || 'other',
        label: titleCase(row._id || 'other'),
        count: row.count || 0,
        monthlyPayroll: roundMoney(row.monthlyPayroll),
      })),
      joinedRows: joinedRows.map((row) => ({
        department: row._id || 'other',
        label: titleCase(row._id || 'other'),
        count: row.count || 0,
      })),
      recentEmployees: recentEmployees.map((employee) => ({
        _id: employee._id,
        name: employee.name,
        phone: employee.phone,
        position: employee.position,
        department: employee.department,
        salary: employee.salary,
        joiningDate: employee.joiningDate,
        status: employee.status,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
