const { Booking, Payment } = require('../models');
const { v4: uuidv4 } = require('uuid');

// Simulate mobile money payment
exports.simulateMobileMoneyPayment = async (req, res) => {
  try {
    const { bookingReference, phoneNumber, amount } = req.body;

    // Find booking
    const booking = await Booking.findOne({
      where: { bookingReference }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already paid'
      });
    }

    // Validate amount
    if (parseFloat(amount) !== parseFloat(booking.totalAmount)) {
      return res.status(400).json({
        success: false,
        message: 'Payment amount does not match booking total'
      });
    }

    // Generate transaction reference
    const transactionRef = `MM${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Simulate payment processing (90% success rate)
    const isSuccessful = Math.random() > 0.1;

    if (isSuccessful) {
      // Create payment record
      const payment = await Payment.create({
        bookingId: booking.id,
        amount: booking.totalAmount,
        paymentMethod: 'mobile_money',
        transactionReference: transactionRef,
        status: 'completed',
        phoneNumber,
        paidAt: new Date()
      });

      // Update booking status
      await booking.update({
        paymentStatus: 'paid',
        confirmedAt: new Date()
      });

      res.json({
        success: true,
        message: 'Payment successful',
        data: {
          transactionReference: transactionRef,
          amount: booking.totalAmount,
          paymentMethod: 'Mobile Money',
          paidAt: payment.paidAt,
          booking: {
            reference: booking.bookingReference,
            status: 'confirmed'
          }
        }
      });
    } else {
      // Simulate payment failure
      const payment = await Payment.create({
        bookingId: booking.id,
        amount: booking.totalAmount,
        paymentMethod: 'mobile_money',
        transactionReference: transactionRef,
        status: 'failed',
        phoneNumber,
        failureReason: 'Insufficient balance or network error'
      });

      res.status(400).json({
        success: false,
        message: 'Payment failed',
        data: {
          transactionReference: transactionRef,
          reason: 'Insufficient balance or network error',
          canRetry: true
        }
      });
    }

  } catch (error) {
    console.error('Mobile money payment simulation error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment processing error'
    });
  }
};

// Simulate card payment
exports.simulateCardPayment = async (req, res) => {
  try {
    const { 
      bookingReference, 
      cardNumber, 
      expiryMonth, 
      expiryYear, 
      cvv, 
      cardholderName,
      amount 
    } = req.body;

    // Find booking
    const booking = await Booking.findOne({
      where: { bookingReference }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already paid'
      });
    }

    // Validate amount
    if (parseFloat(amount) !== parseFloat(booking.totalAmount)) {
      return res.status(400).json({
        success: false,
        message: 'Payment amount does not match booking total'
      });
    }

    // Simple card validation
    if (!cardNumber || cardNumber.length < 13 || cardNumber.length > 19) {
      return res.status(400).json({
        success: false,
        message: 'Invalid card number'
      });
    }

    // Generate transaction reference
    const transactionRef = `CD${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Simulate different card scenarios
    const lastDigit = parseInt(cardNumber.slice(-1));
    let isSuccessful;
    let failureReason = null;

    if (lastDigit === 0) {
      isSuccessful = false;
      failureReason = 'Insufficient funds';
    } else if (lastDigit === 1) {
      isSuccessful = false;
      failureReason = 'Card declined by bank';
    } else if (lastDigit === 2) {
      isSuccessful = false;
      failureReason = 'Card expired';
    } else {
      isSuccessful = true; // 70% success rate for other cards
    }

    if (isSuccessful) {
      // Create payment record
      const payment = await Payment.create({
        bookingId: booking.id,
        amount: booking.totalAmount,
        paymentMethod: 'card',
        transactionReference: transactionRef,
        status: 'completed',
        cardLast4: cardNumber.slice(-4),
        cardholderName,
        paidAt: new Date()
      });

      // Update booking status
      await booking.update({
        paymentStatus: 'paid',
        confirmedAt: new Date()
      });

      res.json({
        success: true,
        message: 'Payment successful',
        data: {
          transactionReference: transactionRef,
          amount: booking.totalAmount,
          paymentMethod: 'Card',
          cardLast4: cardNumber.slice(-4),
          paidAt: payment.paidAt,
          booking: {
            reference: booking.bookingReference,
            status: 'confirmed'
          }
        }
      });
    } else {
      // Create failed payment record
      const payment = await Payment.create({
        bookingId: booking.id,
        amount: booking.totalAmount,
        paymentMethod: 'card',
        transactionReference: transactionRef,
        status: 'failed',
        cardLast4: cardNumber.slice(-4),
        cardholderName,
        failureReason
      });

      res.status(400).json({
        success: false,
        message: 'Payment failed',
        data: {
          transactionReference: transactionRef,
          reason: failureReason,
          canRetry: failureReason !== 'Card expired'
        }
      });
    }

  } catch (error) {
    console.error('Card payment simulation error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment processing error'
    });
  }
};

// Simulate cash payment confirmation (for operators/agents)
exports.confirmCashPayment = async (req, res) => {
  try {
    const { bookingReference, amount, agentId, agentName } = req.body;

    // Find booking
    const booking = await Booking.findOne({
      where: { bookingReference }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already paid'
      });
    }

    // Generate transaction reference
    const transactionRef = `CSH${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Create payment record
    const payment = await Payment.create({
      bookingId: booking.id,
      amount: amount || booking.totalAmount,
      paymentMethod: 'cash',
      transactionReference: transactionRef,
      status: 'completed',
      agentId,
      agentName,
      paidAt: new Date()
    });

    // Update booking status
    await booking.update({
      paymentStatus: 'paid',
      confirmedAt: new Date()
    });

    res.json({
      success: true,
      message: 'Cash payment confirmed',
      data: {
        transactionReference: transactionRef,
        amount: payment.amount,
        paymentMethod: 'Cash',
        agentName,
        paidAt: payment.paidAt,
        booking: {
          reference: booking.bookingReference,
          status: 'confirmed'
        }
      }
    });

  } catch (error) {
    console.error('Cash payment confirmation error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment confirmation error'
    });
  }
};

// Get payment status
exports.getPaymentStatus = async (req, res) => {
  try {
    const { transactionReference } = req.params;

    const payment = await Payment.findOne({
      where: { transactionReference },
      include: [
        {
          model: Booking,
          as: 'booking',
          attributes: ['bookingReference', 'totalAmount', 'paymentStatus']
        }
      ]
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    res.json({
      success: true,
      data: { payment }
    });

  } catch (error) {
    console.error('Get payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving payment status'
    });
  }
};

// Get booking payment history
exports.getBookingPayments = async (req, res) => {
  try {
    const { bookingReference } = req.params;

    const booking = await Booking.findOne({
      where: { bookingReference },
      include: [
        {
          model: Payment,
          as: 'payments',
          order: [['createdAt', 'DESC']]
        }
      ]
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.json({
      success: true,
      data: {
        booking: {
          reference: booking.bookingReference,
          totalAmount: booking.totalAmount,
          paymentStatus: booking.paymentStatus,
          payments: booking.payments
        }
      }
    });

  } catch (error) {
    console.error('Get booking payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving payment history'
    });
  }
};