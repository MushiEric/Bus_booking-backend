const express = require('express');
const router = express.Router();
const operatorController = require('../controllers/operatorController');
const { body } = require('express-validator');
const { 
  authenticateToken, 
  requireOperator, 
  requireActiveOperator 
} = require('../middleware/auth');

// Validation for operator profile creation (for authenticated users)
const validateOperatorProfile = [
  body('company_name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be between 2 and 100 characters'),
  
  body('license_number')
    .trim()
    .isLength({ min: 5, max: 50 })
    .withMessage('License number must be between 5 and 50 characters'),
  
  body('operator_email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Invalid operator email format'),
  
  body('contact_phone')
    .optional()
    .trim()
    .isMobilePhone('any')
    .withMessage('Invalid contact phone number'),
  
  body('office_address')
    .trim()
    .isLength({ min: 10, max: 200 })
    .withMessage('Office address must be between 10 and 200 characters'),
  
  body('tinNumber')
    .trim()
    .isLength({ min: 9, max: 20 })
    .withMessage('TIN number must be between 9 and 20 characters'),
  
  body('operatingRegions')
    .optional()
    .isArray()
    .withMessage('Operating regions must be an array')
    .custom((regions) => {
      const validRegions = [
        'arusha', 'dar_es_salaam', 'dodoma', 'geita', 'iringa', 'kagera',
        'katavi', 'kigoma', 'kilimanjaro', 'lindi', 'manyara', 'mara',
        'mbeya', 'morogoro', 'mtwara', 'mwanza', 'njombe', 'pemba_north',
        'pemba_south', 'pwani', 'rukwa', 'ruvuma', 'shinyanga', 'simiyu',
        'singida', 'songwe', 'tabora', 'tanga', 'zanzibar_central_south',
        'zanzibar_north', 'zanzibar_urban_west'
      ];
      
      if (regions && regions.length > 0) {
        const invalidRegions = regions.filter(region => !validRegions.includes(region));
        if (invalidRegions.length > 0) {
          throw new Error(`Invalid regions: ${invalidRegions.join(', ')}`);
        }
      }
      return true;
    })
];

// Validation for operator login
const validateOperatorLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// Validation for profile update
const validateProfileUpdate = [
  body('companyName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be between 2 and 100 characters'),
  
  body('contactPhone')
    .optional()
    .matches(/^[\+]?[0-9]{9,15}$/)
    .withMessage('Valid phone number is required'),
  
  body('contactAddress')
    .optional()
    .trim()
];

// Validation for password change
const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) {
        throw new Error('New password must be different from current password');
      }
      return true;
    }),
  
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match');
      }
      return true;
    })
];

// Protected routes - require authentication
// Create operator profile (for authenticated users with operator role)
router.post('/register', authenticateToken, validateOperatorProfile, operatorController.registerOperator);

router.post('/complete-registration', [
  body('invitationToken')
    .notEmpty()
    .withMessage('Invitation token is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('confirmPassword')
    .notEmpty()
    .withMessage('Password confirmation is required')
], operatorController.completeRegistration);

router.post('/login', validateOperatorLogin, operatorController.login);

// Protected routes (require operator authentication)
router.get('/profile', 
  authenticateToken, 
  requireOperator, 
  operatorController.getProfile
);

router.put('/profile', 
  authenticateToken, 
  requireOperator, 
  validateProfileUpdate, 
  operatorController.updateProfile
);

router.put('/change-password', 
  authenticateToken, 
  requireOperator, 
  validatePasswordChange, 
  operatorController.changePassword
);

// Admin routes (require admin authentication)
const { requireAdmin } = require('../middleware/auth');

router.post('/admin/create-account', 
  authenticateToken,
  requireAdmin,
  [
    body('companyName')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Company name must be between 2 and 100 characters'),
    
    body('businessLicense')
      .trim()
      .notEmpty()
      .withMessage('Business license is required'),
    
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Valid email is required'),
    
    body('contactPhone')
      .matches(/^[\+]?[0-9]{9,15}$/)
      .withMessage('Valid phone number is required'),
    
    body('contactAddress')
      .optional()
      .trim(),
    
    body('operatingRegions')
      .optional()
      .isArray()
      .withMessage('Operating regions must be an array of region IDs')
  ],
  operatorController.createOperatorAccount
);

router.get('/admin/all', 
  authenticateToken,
  requireAdmin,
  operatorController.getAllOperators
);

router.put('/admin/:operatorId/status', 
  authenticateToken,
  requireAdmin,
  [
    body('status')
      .isIn(['pending', 'active', 'suspended', 'inactive'])
      .withMessage('Invalid status')
  ],
  operatorController.updateOperatorStatus
);

module.exports = router;