const Animal = require('../models/Animal');
const MilkRecord = require('../models/MilkRecord');
const HealthRecord = require('../models/HealthRecord');
const Vaccination = require('../models/Vaccination');
const Transaction = require('../models/Transaction');
const Branch = require('../models/Branch');
const resolveBranchId = require('../utils/resolveBranch');
const { canAccessBranch, getScopedBranchQuery } = require('../utils/accessScope');
const {
  attachLatestMilkProduction,
  getUtcDayRange,
  syncStoredMilkProduction,
} = require('../utils/milkProduction');
const {
  ensureUniqueAnimalTag,
  getAnimalTagQuery,
  normalizeAnimalTag,
} = require('../utils/animalTag');

const getScopedAnimalQuery = (req) => {
  return getScopedBranchQuery(req);
};

/**
 * @desc    Get all animals
 * @route   GET /api/animals
 * @access  Owner, Manager
 */
const getAnimals = async (req, res, next) => {
  try {
    const animals = await Animal.find(getScopedAnimalQuery(req))
      .populate('branch', 'name location isActive')
      .sort({ createdAt: -1 });
    res.json(await attachLatestMilkProduction(animals));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get active female animals eligible for milk recording
 * @route   GET /api/animals/milk-eligible
 * @access  Owner, Manager
 */
const getMilkEligibleAnimals = async (req, res, next) => {
  try {
    const animals = await Animal.find({
      ...getScopedAnimalQuery(req),
      gender: 'Female',
      status: 'active',
    })
      .populate('branch', 'name location isActive')
      .sort({ tag: 1, name: 1 });

    const activeBranchAnimals = animals.filter(
      (animal) => animal.branch && animal.branch.isActive !== false
    );

    res.json(await attachLatestMilkProduction(activeBranchAnimals));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single animal
 * @route   GET /api/animals/:id
 * @access  Owner, Manager
 */
const getAnimalById = async (req, res, next) => {
  try {
    const animal = await Animal.findById(req.params.id)
      .populate('branch', 'name location isActive');
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found' });
    }
    if (!canAccessBranch(animal, req)) {
      return res.status(403).json({ message: 'You can only access animals from your assigned branch.' });
    }
    const [animalWithMilk] = await attachLatestMilkProduction([animal]);
    res.json(animalWithMilk);
  } catch (error) {
    next(error);
  }
};

const createAnimal = async (req, res, next) => {
  try {
    const payload = {};
    ['tag', 'name', 'breed', 'age', 'gender', 'healthStatus', 'weight'].forEach((field) => {
      if (req.body[field] !== undefined) payload[field] = req.body[field];
    });
    payload.tag = await ensureUniqueAnimalTag(payload.tag);
    payload.branch = await resolveBranchId(req);
    payload.milkProduction = 0;

    const animal = await Animal.create(payload);
    res.status(201).json(animal);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update animal
 * @route   PUT /api/animals/:id
 * @access  Owner, Manager
 */
const updateAnimal = async (req, res, next) => {
  try {
    const animal = await Animal.findById(req.params.id);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found' });
    }
    if (!canAccessBranch(animal, req)) {
      return res.status(403).json({ message: 'You can only update animals from your assigned branch.' });
    }

    const updates = { ...req.body };
    if (req.user?.role === 'manager') {
      delete updates.branch;
    }
    if (updates.branch !== undefined) {
      const activeBranch = await Branch.exists({ _id: updates.branch, isActive: true });
      if (!activeBranch) {
        return res.status(400).json({ message: 'Please select an active branch for this animal.' });
      }
    }
    if (updates.tag !== undefined && String(updates.tag).trim() !== animal.tag) {
      updates.tag = await ensureUniqueAnimalTag(normalizeAnimalTag(updates.tag), animal._id);
    }

    if (updates.status === 'sold' && animal.status !== 'sold') {
      return res.status(400).json({ message: 'Use Sell Animal to mark an animal as sold so the sale, payment, and due amount stay synced.' });
    }

    if (animal.status === 'sold' && updates.status && updates.status !== 'sold') {
      return res.status(400).json({ message: 'Sold animals cannot be reactivated from Edit Animal. Correct the sale transaction instead.' });
    }

    // Prevent manual milkProduction drift.
    // If gender is Male or status is sold/deceased, set milkProduction to 0.
    const newGender = updates.gender !== undefined ? updates.gender : animal.gender;
    const newStatus = updates.status !== undefined ? updates.status : animal.status;

    if (newGender === 'Male' || newStatus === 'sold' || newStatus === 'deceased') {
      animal.milkProduction = 0;
    }
    // We explicitly do not update animal.milkProduction from updates.milkProduction

    // Apply other allowed fields
    const allowedFields = ['tag', 'name', 'breed', 'age', 'gender', 'healthStatus', 'status', 'weight', 'branch'];
    allowedFields.forEach((field) => {
      if (updates[field] !== undefined) {
        animal[field] = updates[field];
      }
    });

    await animal.save();

    const updatedAnimal = await Animal.findById(animal._id).populate('branch', 'name location isActive');
    const [animalWithMilk] = await attachLatestMilkProduction([updatedAnimal]);
    res.json(animalWithMilk);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete animal
 * @route   DELETE /api/animals/:id
 * @access  Owner
 */
const deleteAnimal = async (req, res, next) => {
  try {
    const animal = await Animal.findById(req.params.id);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found' });
    }

    // Only owner can delete
    if (req.user.role !== 'owner') {
      return res.status(403).json({ message: 'Access denied. Only the owner can delete animal records.' });
    }

    const [milkRecordCount, healthRecordCount, vaccinationCount, transactionCount] = await Promise.all([
      MilkRecord.countDocuments({ animalId: animal._id }),
      HealthRecord.countDocuments({ animal: animal._id }),
      Vaccination.countDocuments({ animal: animal._id }),
      Transaction.countDocuments({
        $or: [
          { animal: animal._id },
          { animalTag: getAnimalTagQuery(animal.tag) },
        ],
      }),
    ]);

    if (milkRecordCount || healthRecordCount || vaccinationCount || transactionCount) {
      return res.status(400).json({
        message: 'This animal has linked history. Change its status instead of deleting it.',
      });
    }

    await animal.deleteOne();
    res.json({ message: 'Animal deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all milk records
 * @route   GET /api/animals/milk-records
 * @access  Owner, Manager
 */
const getMilkRecords = async (req, res, next) => {
  try {
    const animalScope = getScopedAnimalQuery(req);
    const animalIds = req.user?.role === 'manager'
      ? await Animal.find(animalScope).distinct('_id')
      : null;
    const records = await MilkRecord.find(animalIds ? { animalId: { $in: animalIds } } : {})
      .populate('animalId', 'tag name breed')
      .sort({ date: -1 });
    res.json(records);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add milk production record
 * @route   POST /api/animals/milk-records
 * @access  Owner, Manager
 */
const addMilkRecord = async (req, res, next) => {
  try {
    const { animalId, date, quantity, shift, quality } = req.body;

    if (!animalId || !date || quantity === undefined || !shift) {
      return res.status(400).json({ message: 'Please provide animalId, date, quantity, and shift' });
    }
    const numericQuantity = Number(quantity);
    if (!Number.isFinite(numericQuantity) || numericQuantity <= 0) {
      return res.status(400).json({ message: 'Milk quantity must be greater than zero' });
    }
    if (!['morning', 'evening'].includes(shift)) {
      return res.status(400).json({ message: 'Please select a valid milk shift' });
    }
    if (quality !== undefined && !['A', 'B', 'C'].includes(quality)) {
      return res.status(400).json({ message: 'Please select a valid milk quality grade' });
    }

    // 1. Validation for animal existence and active/female eligibility
    const animal = await Animal.findById(animalId);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found' });
    }
    if (!canAccessBranch(animal, req)) {
      return res.status(403).json({ message: 'You can only add milk records for your assigned branch.' });
    }
    if (animal.gender !== 'Female' || animal.status !== 'active') {
      return res.status(400).json({ message: 'Only active female animals are eligible for milk production recording' });
    }
    const activeBranch = animal.branch && await Branch.exists({
      _id: animal.branch,
      isActive: true,
    });
    if (!activeBranch) {
      return res.status(400).json({
        message: 'Assign this animal to an active branch before recording milk production.',
      });
    }

    // 2. Normalize duplicate checks using that date's UTC day range
    const dayRange = getUtcDayRange(date);
    if (!dayRange) {
      return res.status(400).json({ message: 'Please select a valid production date' });
    }
    const { start, end } = dayRange;
    const datePart = start.toISOString().split('T')[0];

    const duplicate = await MilkRecord.findOne({
      animalId,
      shift,
      date: {
        $gte: start,
        $lt: end,
      },
    });

    if (duplicate) {
      return res.status(400).json({ message: `A milk record for this animal on ${datePart} (${shift} shift) already exists` });
    }

    // 3. Create the record
    const record = await MilkRecord.create({
      animalId,
      date: start,
      quantity: numericQuantity,
      shift,
      quality: quality || 'A',
    });

    // 4. Keep the legacy display field aligned to the latest production day.
    // Backdated entries must not replace a newer daily total.
    await syncStoredMilkProduction(animal._id).catch((syncError) => {
      // MilkRecord is the source of truth; a legacy display-field sync failure
      // must not make the user retry and create a duplicate record.
      console.error('Milk production display sync failed:', syncError);
    });

    res.status(201).json(record);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A milk record already exists for this animal, date, and shift.',
      });
    }
    next(error);
  }
};

/**
 * @desc    Get animal profile details (for profile page view)
 * @route   GET /api/animals/:id/profile
 * @access  Owner, Manager
 */
const getAnimalProfile = async (req, res, next) => {
  try {
    const animal = await Animal.findById(req.params.id).populate('branch', 'name location isActive');
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found' });
    }
    if (!canAccessBranch(animal, req)) {
      return res.status(403).json({ message: 'You can only view animals from your assigned branch.' });
    }

    const [healthRecords, vaccinations, milkRecords] = await Promise.all([
      HealthRecord.find({ animal: animal._id })
        .populate('medicineVendor', 'name contact category status')
        .sort({ date: -1 }),
      Vaccination.find({ animal: animal._id })
        .populate('medicineVendor', 'name contact category status')
        .sort({ date: -1 }),
      MilkRecord.find({ animalId: animal._id })
        .sort({ date: -1 }),
    ]);

    // Derived stats
    const lastMilkEntry = milkRecords[0] ? {
      date: milkRecords[0].date,
      quantity: milkRecords[0].quantity,
      shift: milkRecords[0].shift
    } : null;

    const dailyTotalsMap = {};
    milkRecords.forEach(r => {
      const dateStr = r.date.toISOString().split('T')[0];
      dailyTotalsMap[dateStr] = (dailyTotalsMap[dateStr] || 0) + r.quantity;
    });

    const sortedDates = Object.keys(dailyTotalsMap).sort((a, b) => b.localeCompare(a));
    const recentDailyTotal = sortedDates[0] ? dailyTotalsMap[sortedDates[0]] : 0;

    const last7Dates = sortedDates.slice(0, 7);
    const sumDaily = last7Dates.reduce((sum, d) => sum + dailyTotalsMap[d], 0);
    const recentDailyAverage = last7Dates.length > 0 ? Math.round((sumDaily / last7Dates.length) * 10) / 10 : 0;

    const latestHealthCondition = healthRecords[0] ? {
      condition: healthRecords[0].condition,
      date: healthRecords[0].date
    } : null;

    // Filter vaccinations with nextDueDate and sort by nextDueDate
    const vWithDueDate = vaccinations.filter(v => v.nextDueDate).sort((a, b) => new Date(a.nextDueDate) - new Date(b.nextDueDate));
    const nextVaccinationDue = vWithDueDate[0] ? vWithDueDate[0].nextDueDate : null;
    const isVaccinationOverdue = nextVaccinationDue ? new Date(nextVaccinationDue) < new Date() : false;

    const [animalWithMilk] = await attachLatestMilkProduction([animal]);

    res.json({
      animal: animalWithMilk,
      recentMilk: milkRecords.slice(0, 10),
      healthRecords,
      vaccinations,
      derivedStats: {
        lastMilkEntry,
        recentDailyTotal,
        recentDailyAverage,
        latestHealthCondition,
        nextVaccinationDue,
        isVaccinationOverdue,
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAnimals,
  getMilkEligibleAnimals,
  getAnimalById,
  createAnimal,
  updateAnimal,
  deleteAnimal,
  getMilkRecords,
  addMilkRecord,
  getAnimalProfile,
};
