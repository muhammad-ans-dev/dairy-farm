const express = require('express');
const router = express.Router();
const { createDelivery, getAllDeliveries, getDeliveryById, updateDelivery, deleteDelivery } = require('../controllers/deliveryController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

router.use(protect);
router.use(authorize('owner', 'manager'));

router.get('/', getAllDeliveries);
router.get('/:id', getDeliveryById);
router.post('/', createDelivery);
router.put('/:id', updateDelivery);
router.delete('/:id', authorize('owner'), deleteDelivery);

module.exports = router;
