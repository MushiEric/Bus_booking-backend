const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const busController = require('../controllers/busController');

// Validation for bus creation and updates
const validateBus = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Bus name must be between 2 and 100 characters'),
  
  body('licensePlate')
    .trim()
    .isLength({ min: 6, max: 20 })
    .withMessage('License plate must be between 6 and 20 characters')
    .matches(/^[A-Z0-9\-\s]+$/)
    .withMessage('License plate can only contain letters, numbers, hyphens, and spaces'),
  
  body('capacity')
    .isInt({ min: 10, max: 80 })
    .withMessage('Bus capacity must be between 10 and 80 seats'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  
  body('busModel')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Bus model cannot exceed 50 characters'),
  
  body('busType')
    .optional()
    .isIn(['standard', 'luxury', 'vip', 'semi_luxury'])
    .withMessage('Bus type must be one of: standard, luxury, vip, semi_luxury'),
  
  body('manufacturer')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Manufacturer cannot exceed 50 characters'),
  
  body('year')
    .optional()
    .isInt({ min: 1990, max: new Date().getFullYear() + 1 })
    .withMessage(`Year must be between 1990 and ${new Date().getFullYear() + 1}`),
  
  body('features')
    .optional()
    .isArray()
    .withMessage('Features must be an array')
    .custom((features) => {
      const validFeatures = [
        'air_conditioning', 'wifi', 'usb_charging', 'power_outlets', 
        'reclining_seats', 'tv_entertainment', 'reading_lights', 
        'blankets', 'snacks', 'water', 'toilet', 'gps_tracking'
      ];
      
      if (features && features.length > 0) {
        const invalidFeatures = features.filter(feature => !validFeatures.includes(feature));
        if (invalidFeatures.length > 0) {
          throw new Error(`Invalid features: ${invalidFeatures.join(', ')}`);
        }
      }
      return true;
    }),
  
  body('status')
    .optional()
    .isIn(['active', 'maintenance', 'inactive', 'retired'])
    .withMessage('Status must be one of: active, maintenance, inactive, retired')
];

// Validation for bus updates (more lenient)
const validateBusUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Bus name must be between 2 and 100 characters'),
  
  body('licensePlate')
    .optional()
    .trim()
    .isLength({ min: 6, max: 20 })
    .withMessage('License plate must be between 6 and 20 characters')
    .matches(/^[A-Z0-9\-\s]+$/)
    .withMessage('License plate can only contain letters, numbers, hyphens, and spaces'),
  
  body('capacity')
    .optional()
    .isInt({ min: 10, max: 80 })
    .withMessage('Bus capacity must be between 10 and 80 seats'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  
  body('busModel')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Bus model cannot exceed 50 characters'),
  
  body('busType')
    .optional()
    .isIn(['standard', 'luxury', 'vip', 'semi_luxury'])
    .withMessage('Bus type must be one of: standard, luxury, vip, semi_luxury'),
  
  body('manufacturer')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Manufacturer cannot exceed 50 characters'),
  
  body('year')
    .optional()
    .isInt({ min: 1990, max: new Date().getFullYear() + 1 })
    .withMessage(`Year must be between 1990 and ${new Date().getFullYear() + 1}`),
  
  body('features')
    .optional()
    .isArray()
    .withMessage('Features must be an array'),
  
  body('status')
    .optional()
    .isIn(['active', 'maintenance', 'inactive', 'retired'])
    .withMessage('Status must be one of: active, maintenance, inactive, retired')
];

// Public routes
// Get all buses (public with filters)
router.get('/', busController.getAllBuses);

// Get single bus by ID (public)
router.get('/:id', busController.getBusById);

// Protected routes - require authentication
// Create new bus (operator only)
router.post('/', authenticateToken, validateBus, busController.createBus);

// Get operator's buses (operator only)
router.get('/operator/my-buses', authenticateToken, busController.getOperatorBuses);

// Update bus (operator only - own buses)
router.put('/:id', authenticateToken, validateBusUpdate, busController.updateBus);

// Delete bus (operator only - own buses)
router.delete('/:id', authenticateToken, busController.deleteBus);

module.exports = router;
