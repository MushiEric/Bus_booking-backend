const { Payment, Booking } = require('../models');
const PaymentService = require('../services/paymentService');

const paymentService = new PaymentService();

// Generic webhook handler for payment confirmations
exports.handlePaymentWebhook = async (req, res) => {
  try {
    const { provider } = req.params;
    const webhookData = req.body;

    console.log(`Received webhook from ${provider}:`, webhookData);

    // Verify webhook signature (implement per provider)
    if (!verifyWebhookSignature(provider, req)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid webhook signature'
      });
    }

    // Process webhook based on provider
    let paymentUpdate = null;

    switch (provider) {
      case 'mpesa':
        paymentUpdate = await processMPesaWebhook(webhookData);
        break;
      case 'stripe':
        paymentUpdate = await processStripeWebhook(webhookData);
        break;
      case 'paypal':
        paymentUpdate = await processPayPalWebhook(webhookData);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Unsupported payment provider'
        });
    }

    if (paymentUpdate) {
      const { paymentReference, status, transactionId } = paymentUpdate;

      // Update payment record
      const payment = await Payment.findOne({
        where: { paymentReference },
        include: [{ model: Booking, as: 'booking' }]
      });

      if (payment) {
        await payment.update({
          status,
          gatewayTransactionId: transactionId,
          ...(status === 'completed' && { paidAt: new Date() }),
          ...(status === 'failed' && { failedAt: new Date() })
        });

        // Update booking if payment completed
        if (status === 'completed' && payment.booking) {
          await payment.booking.update({
            status: 'confirmed',
            paymentStatus: 'paid',
            confirmedAt: new Date()
          });
        }

        console.log(`Payment ${paymentReference} updated to ${status}`);
      }
    }

    res.json({ success: true, message: 'Webhook processed' });

  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({
      success: false,
      message: 'Webhook processing failed'
    });
  }
};

// M-Pesa webhook processor
async function processMPesaWebhook(data) {
  // Mock M-Pesa webhook processing
  if (data.Body && data.Body.stkCallback) {
    const callback = data.Body.stkCallback;
    const resultCode = callback.ResultCode;
    
    return {
      paymentReference: callback.MerchantRequestID,
      status: resultCode === 0 ? 'completed' : 'failed',
      transactionId: callback.CallbackMetadata?.Item?.find(item => 
        item.Name === 'MpesaReceiptNumber'
      )?.Value
    };
  }
  
  return null;
}

// Stripe webhook processor
async function processStripeWebhook(data) {
  // Mock Stripe webhook processing
  if (data.type === 'payment_intent.succeeded') {
    return {
      paymentReference: data.data.object.metadata.paymentReference,
      status: 'completed',
      transactionId: data.data.object.id
    };
  }
  
  if (data.type === 'payment_intent.payment_failed') {
    return {
      paymentReference: data.data.object.metadata.paymentReference,
      status: 'failed',
      transactionId: data.data.object.id
    };
  }
  
  return null;
}

// PayPal webhook processor
async function processPayPalWebhook(data) {
  // Mock PayPal webhook processing
  if (data.event_type === 'PAYMENT.SALE.COMPLETED') {
    return {
      paymentReference: data.resource.custom,
      status: 'completed',
      transactionId: data.resource.id
    };
  }
  
  return null;
}

// Verify webhook signature (implement per provider)
function verifyWebhookSignature(provider, req) {
  // In production, implement actual signature verification
  // For now, return true for mock purposes
  return true;
}

// All exports are already done above using exports.functionName