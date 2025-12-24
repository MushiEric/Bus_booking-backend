const express = require('express');
const router = express.Router();
const paymentSimulationController = require('../controllers/paymentSimulationController');
const { body } = require('express-validator');
const { requireOperator, authenticateToken } = require('../middleware/auth');

// Validation for mobile money payment
const validateMobileMoneyPayment = [
  body('bookingReference')
    .notEmpty()
    .withMessage('Booking reference is required'),
  
  body('phoneNumber')
    .matches(/^[\+]?[0-9]{9,15}$/)
    .withMessage('Valid phone number is required'),
  
  body('amount')
    .isDecimal({ decimal_digits: '0,2' })
    .withMessage('Valid amount is required')
];

// Validation for card payment
const validateCardPayment = [
  body('bookingReference')
    .notEmpty()
    .withMessage('Booking reference is required'),
  
  body('cardNumber')
    .isLength({ min: 13, max: 19 })
    .isNumeric()
    .withMessage('Valid card number is required'),
  
  body('expiryMonth')
    .isInt({ min: 1, max: 12 })
    .withMessage('Valid expiry month is required'),
  
  body('expiryYear')
    .isInt({ min: new Date().getFullYear() })
    .withMessage('Valid expiry year is required'),
  
  body('cvv')
    .isLength({ min: 3, max: 4 })
    .isNumeric()
    .withMessage('Valid CVV is required'),
  
  body('cardholderName')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Cardholder name is required'),
  
  body('amount')
    .isDecimal({ decimal_digits: '0,2' })
    .withMessage('Valid amount is required')
];

// Validation for cash payment confirmation
const validateCashPayment = [
  body('bookingReference')
    .notEmpty()
    .withMessage('Booking reference is required'),
  
  body('amount')
    .optional()
    .isDecimal({ decimal_digits: '0,2' })
    .withMessage('Valid amount is required'),
  
  body('agentId')
    .optional()
    .isString()
    .withMessage('Agent ID must be a string'),
  
  body('agentName')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Agent name is required')
];

// Public payment simulation routes
router.post('/simulate/mobile-money', 
  validateMobileMoneyPayment, 
  paymentSimulationController.simulateMobileMoneyPayment
);

router.post('/simulate/card', 
  validateCardPayment, 
  paymentSimulationController.simulateCardPayment
);

// Protected routes (require operator authentication for cash payments)
router.post('/simulate/cash', 
  authenticateToken,
  requireOperator,
  validateCashPayment, 
  paymentSimulationController.confirmCashPayment
);

// Payment status and history routes
router.get('/status/:transactionReference', 
  paymentSimulationController.getPaymentStatus
);

router.get('/booking/:bookingReference/history', 
  paymentSimulationController.getBookingPayments
);

module.exports = router;