const mongoose = require('mongoose');
const Animal = require('../models/Animal');
const MilkRecord = require('../models/MilkRecord');

const isMilkEligible = (animal) => (
  animal?.gender === 'Female' && animal?.status === 'active'
);

const getUtcDayRange = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const start = new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  ));

  return {
    start,
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000),
  };
};

const getLatestDailyProductionMap = async (animalIds = []) => {
  const ids = animalIds
    .filter(Boolean)
    .map((id) => (
      id instanceof mongoose.Types.ObjectId
        ? id
        : new mongoose.Types.ObjectId(id)
    ));

  if (ids.length === 0) return new Map();

  const rows = await MilkRecord.aggregate([
    { $match: { animalId: { $in: ids } } },
    {
      $group: {
        _id: {
          animalId: '$animalId',
          date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        },
        dailyTotal: { $sum: '$quantity' },
        latestRecordAt: { $max: '$date' },
      },
    },
    { $sort: { latestRecordAt: -1 } },
    {
      $group: {
        _id: '$_id.animalId',
        dailyTotal: { $first: '$dailyTotal' },
        date: { $first: '$_id.date' },
        latestRecordAt: { $first: '$latestRecordAt' },
      },
    },
  ]);

  return new Map(rows.map((row) => [
    String(row._id),
    {
      dailyTotal: Number(row.dailyTotal) || 0,
      date: row.date,
      latestRecordAt: row.latestRecordAt,
    },
  ]));
};

const attachLatestMilkProduction = async (animals = []) => {
  const normalized = animals.map((animal) => (
    typeof animal?.toObject === 'function' ? animal.toObject() : { ...animal }
  ));
  const eligibleIds = normalized
    .filter(isMilkEligible)
    .map((animal) => animal._id);
  const latestMap = await getLatestDailyProductionMap(eligibleIds);

  return normalized.map((animal) => {
    const latest = latestMap.get(String(animal._id));
    return {
      ...animal,
      milkProduction: isMilkEligible(animal) ? (latest?.dailyTotal || 0) : 0,
      latestMilkDate: latest?.date || null,
    };
  });
};

const syncStoredMilkProduction = async (animalId) => {
  const animal = await Animal.findById(animalId).select('gender status');
  if (!animal) return 0;

  let dailyTotal = 0;
  if (isMilkEligible(animal)) {
    const latestMap = await getLatestDailyProductionMap([animal._id]);
    dailyTotal = latestMap.get(String(animal._id))?.dailyTotal || 0;
  }

  await Animal.updateOne(
    { _id: animal._id },
    { $set: { milkProduction: dailyTotal } }
  );

  return dailyTotal;
};

module.exports = {
  attachLatestMilkProduction,
  getLatestDailyProductionMap,
  getUtcDayRange,
  isMilkEligible,
  syncStoredMilkProduction,
};
