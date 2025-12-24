const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticateToken, optionalAuth, requireAdmin } = require('../middleware/auth');
const { body } = require('express-validator');

// Payment initiation validation
const validatePaymentInitiation = [
  body('bookingReference')
    .notEmpty()
    .withMessage('Booking reference is required'),
  
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  
  body('paymentMethod')
    .isIn(['cash', 'card', 'mobile_money', 'bank_transfer', 'wallet'])
    .withMessage('Invalid payment method'),
  
  body('paymentProvider')
    .isIn(['mpesa', 'tigopesa', 'airtelmoney', 'stripe', 'paypal', 'manual', 'mock'])
    .withMessage('Invalid payment provider'),
  
  body('customerPhone')
    .optional()
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Invalid phone number format'),
  
  body('customerEmail')
    .optional()
    .isEmail()
    .withMessage('Invalid email format'),

  body('currency')
    .optional()
    .isLength({ min: 3, max: 3 })
    .withMessage('Currency must be 3 characters (e.g., TZS, USD)')
];

// Refund request validation
const validateRefundRequest = [
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Refund amount must be a positive number'),
  
  body('reason')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Reason must be between 10 and 500 characters'),
  
  body('refundMethod')
    .optional()
    .isIn(['original_payment', 'bank_transfer', 'cash', 'wallet'])
    .withMessage('Invalid refund method')
];

// Public/Guest routes
router.post('/initiate', optionalAuth, validatePaymentInitiation, paymentController.initiatePayment);
router.get('/status/:paymentReference', paymentController.checkPaymentStatus);

// Protected routes (require authentication)
router.get('/my-payments', authenticateToken, paymentController.getPaymentHistory);
router.post('/refund/:paymentReference', authenticateToken, validateRefundRequest, paymentController.requestRefund);
router.get('/refund-status/:refundReference', authenticateToken, paymentController.getRefundStatus);

// Admin routes
router.get('/all', requireAdmin, paymentController.getAllPayments);
router.put('/approve-refund/:refundReference', requireAdmin, paymentController.approveRefund);

module.exports = router;