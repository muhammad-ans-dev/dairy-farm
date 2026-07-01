const Vaccination = require('../models/Vaccination');
const Animal = require('../models/Animal');
const Expense = require('../models/Expense');
const Vendor = require('../models/Vendor');
const Branch = require('../models/Branch');
const resolveBranchId = require('../utils/resolveBranch');
const { canAccessBranch, getUserBranchId } = require('../utils/accessScope');

const isBlank = (value) => value === undefined || value === null || value === '';

const toNumber = (value, fallback = 0) => {
  if (isBlank(value)) return fallback;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
};

const populateVaccination = (query) =>
  query
    .populate('animal', 'tag name breed status branch')
    .populate('medicineVendor', 'name contact category status')
    .populate('expense', 'amount amountPaid balanceDue paymentStatus source');

const canAccessAnimal = (animal, req) => canAccessBranch(animal, req);

const getScopedAnimalIds = async (req) => {
  if (req.user?.role !== 'manager') return null;
  const branchId = getUserBranchId(req);
  if (!branchId) return [];
  return Animal.find({ branch: branchId }).distinct('_id');
};

const assertActiveAnimal = async (animalId, req, res) => {
  const animal = await Animal.findById(animalId).select('tag name breed status branch');
  if (!animal) {
    res.status(404).json({ message: 'Animal not found' });
    return null;
  }
  if (!canAccessAnimal(animal, req)) {
    res.status(403).json({ message: 'You can only manage vaccinations for your assigned branch.' });
    return null;
  }
  if (animal.status !== 'active') {
    res.status(400).json({ message: 'New vaccination records can only be added for active animals.' });
    return null;
  }
  const activeBranch = animal.branch && await Branch.exists({
    _id: animal.branch,
    isActive: true,
  });
  if (!activeBranch) {
    res.status(400).json({
      message: 'Assign this animal to an active branch before adding a vaccination record.',
    });
    return null;
  }
  return animal;
};

const buildPaymentFields = (existingExpense, amount, date) => {
  const amountPaid = existingExpense ? Math.min(toNumber(existingExpense.amountPaid, 0), amount) : amount;
  const balanceDue = Math.max(amount - amountPaid, 0);
  const paymentStatus = amount > 0
    ? (balanceDue <= 0 ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid')
    : 'paid';

  return {
    amountPaid,
    balanceDue,
    paymentStatus,
    paymentMethod: existingExpense?.paymentMethod,
    paymentDueDate: existingExpense?.paymentDueDate,
    paidAt: paymentStatus === 'paid' ? (existingExpense?.paidAt || date || new Date()) : undefined,
  };
};

const syncVaccinationExpense = async (vaccination, req) => {
  const amount = toNumber(vaccination.cost, 0);

  if (amount <= 0) {
    await Expense.deleteMany({ vaccination: vaccination._id });
    if (vaccination.expense) {
      vaccination.expense = undefined;
      await vaccination.save();
    }
    return null;
  }

  const [animal, vendor, existingExpense] = await Promise.all([
    Animal.findById(vaccination.animal).select('tag name branch'),
    vaccination.medicineVendor ? Vendor.findById(vaccination.medicineVendor).select('name') : null,
    Expense.findOne({ vaccination: vaccination._id }),
  ]);

  const paidTo = vendor?.name || vaccination.clinicOrHospitalName || vaccination.doctorName || vaccination.veterinarian || 'Vaccination Service';
  const paymentFields = buildPaymentFields(existingExpense, amount, vaccination.date);
  const expense = await Expense.findOneAndUpdate(
    { vaccination: vaccination._id },
    {
      title: `${animal?.tag || animal?.name || 'Animal'} vaccination`,
      category: 'medical',
      amount,
      date: vaccination.date,
      description: vaccination.vaccineName,
      paidTo,
      vendor: vaccination.medicineVendor || null,
      source: 'animal_vaccination',
      vaccination: vaccination._id,
      branch: animal?.branch || await resolveBranchId(req),
      createdBy: req.user?._id,
      ...paymentFields,
    },
    { upsert: true, new: true, runValidators: true }
  );

  if (!vaccination.expense || vaccination.expense.toString() !== expense._id.toString()) {
    vaccination.expense = expense._id;
    await vaccination.save();
  }

  return expense;
};

/**
 * @desc    Create vaccination record
 * @route   POST /api/vaccinations
 * @access  Owner, Manager
 */
const createVaccination = async (req, res, next) => {
  try {
    const animal = await assertActiveAnimal(req.body.animal, req, res);
    if (!animal) return;

    const vaccination = await Vaccination.create(req.body);
    await syncVaccinationExpense(vaccination, req);

    res.status(201).json(await populateVaccination(Vaccination.findById(vaccination._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all vaccination records
 * @route   GET /api/vaccinations
 * @access  Owner, Manager
 */
const getAllVaccinations = async (req, res, next) => {
  try {
    const animalIds = await getScopedAnimalIds(req);
    const query = animalIds ? { animal: { $in: animalIds } } : {};
    const vaccinations = await populateVaccination(Vaccination.find(query))
      .sort({ date: -1 });
    res.json(vaccinations);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single vaccination record
 * @route   GET /api/vaccinations/:id
 * @access  Owner, Manager
 */
const getVaccinationById = async (req, res, next) => {
  try {
    const vaccination = await populateVaccination(Vaccination.findById(req.params.id));
    if (!vaccination) {
      return res.status(404).json({ message: 'Vaccination record not found' });
    }
    if (req.user?.role === 'manager' && !canAccessAnimal(vaccination.animal, req)) {
      return res.status(403).json({ message: 'You can only access vaccinations for your assigned branch.' });
    }
    res.json(vaccination);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update vaccination record
 * @route   PUT /api/vaccinations/:id
 * @access  Owner, Manager
 */
const updateVaccination = async (req, res, next) => {
  try {
    const vaccination = await Vaccination.findById(req.params.id);
    if (!vaccination) {
      return res.status(404).json({ message: 'Vaccination record not found' });
    }
    const currentAnimal = await Animal.findById(vaccination.animal).select('branch');
    if (!currentAnimal || !canAccessAnimal(currentAnimal, req)) {
      return res.status(403).json({ message: 'You can only update vaccinations for your assigned branch.' });
    }

    const oldAnimalId = vaccination.animal?.toString();
    if (req.body.animal && req.body.animal !== oldAnimalId) {
      const animal = await assertActiveAnimal(req.body.animal, req, res);
      if (!animal) return;
    }

    Object.entries(req.body).forEach(([key, value]) => {
      vaccination[key] = value;
    });

    await vaccination.save();
    await syncVaccinationExpense(vaccination, req);

    res.json(await populateVaccination(Vaccination.findById(vaccination._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete vaccination record
 * @route   DELETE /api/vaccinations/:id
 * @access  Owner
 */
const deleteVaccination = async (req, res, next) => {
  try {
    const vaccination = await Vaccination.findById(req.params.id);
    if (!vaccination) {
      return res.status(404).json({ message: 'Vaccination record not found' });
    }
    await Expense.deleteMany({ vaccination: vaccination._id });
    await vaccination.deleteOne();
    res.json({ message: 'Vaccination record deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createVaccination, getAllVaccinations, getVaccinationById, updateVaccination, deleteVaccination };
