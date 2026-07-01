const express = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const router = express.Router();
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');
const validateRequest = require('../middleware/validateRequest');
const {
  createMessage,
  getMessages,
  markAsRead,
  replyToMessage,
  deleteMessage,
} = require('../controllers/contactMessageController');

const contactMessageRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('email').isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
  body('subject').trim().isLength({ min: 3, max: 150 }).withMessage('Subject must be between 3 and 150 characters.'),
  body('message').trim().isLength({ min: 10, max: 2000 }).withMessage('Message must be between 10 and 2000 characters.'),
  validateRequest,
];

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: Number.parseInt(process.env.CONTACT_RATE_LIMIT_MAX || '5', 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many messages sent. Please try again later.' },
});

// Public contact form submission
router.post('/', contactLimiter, contactMessageRules, createMessage);

// Owner/Manager inbox
router.get('/', protect, authorize('owner', 'manager'), getMessages);
router.put('/:id/read', protect, authorize('owner', 'manager'), markAsRead);
router.post('/:id/reply', protect, authorize('owner', 'manager'), replyToMessage);
router.delete('/:id', protect, authorize('owner', 'manager'), deleteMessage);

module.exports = router;
