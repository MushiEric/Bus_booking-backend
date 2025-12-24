const express = require('express');
const router = express.Router();
const {
    sendBookingConfirmation,
    sendPaymentConfirmation,
    sendTripReminder,
    sendPaymentReminder,
    getUserNotifications,
    getNotificationStats,
    resendNotification
} = require('../controllers/notificationController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { body, param, query } = require('express-validator');
const { handleValidation } = require('../middleware/validation');

// Validation middleware
const validateBookingId = [
    param('bookingId')
        .isInt({ min: 1 })
        .withMessage('Valid booking ID is required'),
    handleValidation
];

const validatePaymentId = [
    param('paymentId')
        .isInt({ min: 1 })
        .withMessage('Valid payment ID is required'),
    handleValidation
];

const validateNotificationId = [
    param('notificationId')
        .isInt({ min: 1 })
        .withMessage('Valid notification ID is required'),
    handleValidation
];

const validateTripReminderBody = [
    body('hoursBeforeDeparture')
        .optional()
        .isInt({ min: 1, max: 72 })
        .withMessage('Hours before departure must be between 1 and 72'),
    handleValidation
];

const validateNotificationQuery = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    query('type')
        .optional()
        .isIn(['booking_confirmation', 'payment_confirmation', 'trip_reminder', 'payment_reminder'])
        .withMessage('Invalid notification type'),
    query('status')
        .optional()
        .isIn(['sent', 'failed', 'pending'])
        .withMessage('Invalid notification status'),
    handleValidation
];

const validateStatsQuery = [
    query('startDate')
        .optional()
        .isISO8601()
        .withMessage('Invalid start date format'),
    query('endDate')
        .optional()
        .isISO8601()
        .withMessage('Invalid end date format'),
    handleValidation
];

// Routes for sending notifications

/**
 * @route   POST /api/notifications/booking-confirmation/:bookingId
 * @desc    Send booking confirmation notification
 * @access  Private (Admin, Staff, or booking owner)
 */
router.post('/booking-confirmation/:bookingId',
    authenticateToken,
    validateBookingId,
    sendBookingConfirmation
);

/**
 * @route   POST /api/notifications/payment-confirmation/:paymentId
 * @desc    Send payment confirmation notification
 * @access  Private (Admin, Staff, or payment owner)
 */
router.post('/payment-confirmation/:paymentId',
    authenticateToken,
    validatePaymentId,
    sendPaymentConfirmation
);

/**
 * @route   POST /api/notifications/trip-reminder/:bookingId
 * @desc    Send trip reminder notification
 * @access  Private (Admin, Staff, or booking owner)
 */
router.post('/trip-reminder/:bookingId',
    authenticateToken,
    validateBookingId,
    validateTripReminderBody,
    sendTripReminder
);

/**
 * @route   POST /api/notifications/payment-reminder/:bookingId
 * @desc    Send payment reminder notification
 * @access  Private (Admin, Staff, or booking owner)
 */
router.post('/payment-reminder/:bookingId',
    authenticateToken,
    validateBookingId,
    sendPaymentReminder
);

// Routes for notification management

/**
 * @route   GET /api/notifications/user
 * @desc    Get user's notification history
 * @access  Private (User gets their own notifications)
 */
router.get('/user',
    authenticateToken,
    validateNotificationQuery,
    getUserNotifications
);

/**
 * @route   GET /api/notifications/stats
 * @desc    Get notification statistics
 * @access  Private (Admin only)
 */
router.get('/stats',
    authenticateToken,
    requireRole(['admin']),
    validateStatsQuery,
    getNotificationStats
);

/**
 * @route   POST /api/notifications/resend/:notificationId
 * @desc    Resend a failed notification
 * @access  Private (Admin, Staff)
 */
router.post('/resend/:notificationId',
    authenticateToken,
    requireRole(['admin', 'staff']),
    validateNotificationId,
    resendNotification
);

module.exports = router;