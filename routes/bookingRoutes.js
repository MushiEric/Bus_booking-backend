const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticateToken, optionalAuth, requireAdmin } = require('../middleware/auth');
const { body } = require('express-validator');

// Validation for seat reservation
const validateSeatReservation = [
  body('tripId')
    .isInt({ min: 1 })
    .withMessage('Trip ID must be a positive integer'),
  
  body('seatIds')
    .isArray({ min: 1 })
    .withMessage('Seat IDs must be a non-empty array')
    .custom((seatIds) => {
      if (!seatIds.every(id => Number.isInteger(id) && id > 0)) {
        throw new Error('All seat IDs must be positive integers');
      }
      return true;
    }),

  body('sessionId')
    .optional()
    .isString()
    .withMessage('Session ID must be a string')
];

// Validation for booking creation
const validateBookingCreation = [
  body('tripId')
    .isInt({ min: 1 })
    .withMessage('Trip ID must be a positive integer'),
  
  body('contactEmail')
    .optional({ checkFalsy: true })
    .isEmail()
    .withMessage('Valid contact email is required'),
  
  body('contactPhone')
    .matches(/^[\+]?[0-9]{9,15}$/)
    .withMessage('Valid contact phone number is required'),
  
  body('selectedSeats')
    .isArray({ min: 1, max: 10 })
    .withMessage('Selected seats must be an array with 1-10 items'),
  
  body('boardingStationId')
    .isInt({ min: 1 })
    .withMessage('Boarding station ID must be a positive integer'),
  
  body('droppingStationId')
    .isInt({ min: 1 })
    .withMessage('Dropping station ID must be a positive integer'),

  body('paymentMethod')
    .optional()
    .customSanitizer(value => {
      // Convert Flutter format to server format
      const mapping = {
        'Mobile Money': 'mobile_money',
        'Cash': 'cash',
        'Card': 'card',
        'Bank Transfer': 'bank_transfer'
      };
      return mapping[value] || value.toLowerCase().replace(/\s+/g, '_');
    })
    .isIn(['cash', 'card', 'mobile_money', 'bank_transfer'])
    .withMessage('Invalid payment method'),

  body('sessionId')
    .optional()
    .isString()
    .withMessage('Session ID must be a string')
];

// Public routes (no authentication required)
router.post('/reserve-seats', validateSeatReservation, bookingController.reserveSeats);
router.post('/create', validateBookingCreation, bookingController.createBooking);
router.get('/reference/:reference', bookingController.getBookingByReference);
router.put('/cancel/:reference', bookingController.cancelBooking);

// Protected routes (require authentication)
router.get('/my-bookings', authenticateToken, bookingController.getUserBookings);
router.put('/confirm-payment/:reference', requireAdmin, bookingController.confirmPayment);

module.exports = router;