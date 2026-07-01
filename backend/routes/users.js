const express = require('express');
const router = express.Router();
const { getUsers, getUserById, createUser, updateUser, deleteUser } = require('../controllers/userController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * User Routes — Owner only
 */
router.use(protect); // All user routes require authentication
router.use(authorize('owner')); // All user routes require owner role

router.route('/').get(getUsers).post(createUser);
router.route('/:id').get(getUserById).put(updateUser).delete(deleteUser);

module.exports = router;
