const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');

// Payment webhook endpoints
// These endpoints should not require authentication as they come from external services
router.post('/payment/:provider', webhookController.handlePaymentWebhook);

module.exports = router;