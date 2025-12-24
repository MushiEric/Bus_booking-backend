const { body, validationResult } = require('express-validator');

// Handle validation errors middleware
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// User registration validation
const validateRegister = [
  body('firstName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('First name should only contain letters and spaces'),

  body('lastName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Last name should only contain letters and spaces'),

  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),

  body('phone')
    .optional()
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Please provide a valid phone number'),

  body('role')
    .optional()
    .isIn(['customer', 'admin', 'operator'])
    .withMessage('Role must be either customer, admin, or operator')
];

// User login validation
const validateLogin = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// Profile update validation
const validateProfileUpdate = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('First name should only contain letters and spaces'),

  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Last name should only contain letters and spaces'),

  body('phone')
    .optional()
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Please provide a valid phone number')
];

// Change password validation
const validateChangePassword = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),

  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),

  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match new password');
      }
      return true;
    })
];

// Bus validation
const validateBus = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Bus name must be between 2 and 100 characters'),

  body('licensePlate')
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage('License plate must be between 3 and 20 characters'),

  body('capacity')
    .isInt({ min: 1, max: 100 })
    .withMessage('Capacity must be between 1 and 100'),

  body('operator')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Operator name must be between 2 and 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters')
];

// Route validation
const validateRoute = [
  body('fromLocation')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('From location must be between 2 and 100 characters'),

  body('toLocation')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('To location must be between 2 and 100 characters'),

  body('distance')
    .isInt({ min: 1 })
    .withMessage('Distance must be a positive integer'),

  body('travelTime')
    .trim()
    .notEmpty()
    .withMessage('Travel time is required')
];

// Trip validation
const validateTrip = [
  body('departureDate')
    .isISO8601()
    .withMessage('Departure date must be a valid date')
    .custom((value) => {
      const date = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (date < today) {
        throw new Error('Departure date cannot be in the past');
      }
      return true;
    }),

  body('departureTime')
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Departure time must be in HH:MM format'),

  body('arrivalTime')
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Arrival time must be in HH:MM format'),

  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),

  body('busId')
    .isInt({ min: 1 })
    .withMessage('Bus ID must be a positive integer'),

  body('routeId')
    .isInt({ min: 1 })
    .withMessage('Route ID must be a positive integer')
];

// Passenger validation
const validatePassenger = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name should only contain letters and spaces'),

  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('phone')
    .trim()
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Please provide a valid phone number'),

  body('gender')
    .isIn(['male', 'female', 'other'])
    .withMessage('Gender must be male, female, or other'),

  body('onboardingStation')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Onboarding station must be between 2 and 100 characters'),

  body('droppingStation')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Dropping station must be between 2 and 100 characters')
];

module.exports = {
  handleValidation,
  validateRegister,
  validateLogin,
  validateProfileUpdate,
  validateChangePassword,
  validateBus,
  validateRoute,
  validateTrip,
  validatePassenger
};