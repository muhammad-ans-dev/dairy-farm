/**
 * Seed Owner Account — Run once to create the initial Farm Owner
 * 
 * Usage:  node scripts/seedAdmin.js
 * 
 * Required environment variables:
 *   SEED_OWNER_NAME     — Owner's display name
 *   SEED_OWNER_EMAIL    — Owner's login email
 *   SEED_OWNER_PASSWORD — Owner's login password (min 6 chars)
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const seedOwner = async () => {
  try {
    // ── Validate required env vars ──────────────────────────────
    const { SEED_OWNER_NAME, SEED_OWNER_EMAIL, SEED_OWNER_PASSWORD } = process.env;

    if (!SEED_OWNER_NAME || !SEED_OWNER_EMAIL || !SEED_OWNER_PASSWORD) {
      console.error('❌ Missing required environment variables.');
      console.error('   Please set the following in your .env file or environment:');
      console.error('     SEED_OWNER_NAME');
      console.error('     SEED_OWNER_EMAIL');
      console.error('     SEED_OWNER_PASSWORD');
      process.exit(1);
    }

    // ── Connect to MongoDB ──────────────────────────────────────
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // ── Check if owner already exists ───────────────────────────
    const existing = await User.findOne({ email: SEED_OWNER_EMAIL.trim().toLowerCase() });
    if (existing) {
      console.log(`⚠️  SKIP: Owner account already exists → ${SEED_OWNER_EMAIL}`);
    } else {
      await User.create({
        name: SEED_OWNER_NAME.trim(),
        email: SEED_OWNER_EMAIL.trim().toLowerCase(),
        password: SEED_OWNER_PASSWORD,
        role: 'owner',
      });
      console.log(`✅ CREATED OWNER: ${SEED_OWNER_EMAIL}`);
    }

    console.log('\n🎉 Done! You can now login via /admin/login');
    console.log('─────────────────────────────────────────');
    console.log('Owner Login: /admin/login → Select "Farm Owner"');
    console.log('Managers can be added later from the Users page.');
    console.log('─────────────────────────────────────────\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

seedOwner();
