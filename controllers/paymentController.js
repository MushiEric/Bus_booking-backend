const { Payment, PaymentRefund, Booking, User } = require('../models');
const PaymentService = require('../services/paymentService');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

const paymentService = new PaymentService();

// Generate unique payment reference
const generatePaymentReference = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `PAY${timestamp}${randomStr}`;
};

// Generate unique refund reference
const generateRefundReference = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `REF${timestamp}${randomStr}`;
};

// Initiate payment
exports.initiatePayment = async (req, res) => {
  const transaction = await req.app.locals.db.sequelize.transaction();

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      bookingReference,
      paymentMethod,
      paymentProvider,
      customerPhone,
      customerEmail,
      amount,
      currency = 'TZS'
    } = req.body;

    const userId = req.user ? req.user.id : null;

    // Verify booking exists and is valid
    const booking = await Booking.findOne({
      where: { 
        bookingReference,
        status: ['pending', 'confirmed'], // Allow payment for pending and confirmed bookings
        ...(userId && { userId }) // If user is logged in, ensure they own the booking
      },
      transaction
    });

    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Booking not found or not eligible for payment'
      });
    }

    // Check if payment amount matches booking amount
    if (parseFloat(amount) !== parseFloat(booking.totalAmount)) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Payment amount does not match booking amount'
      });
    }

    // Check if booking already has a successful payment
    const existingPayment = await Payment.findOne({
      where: {
        bookingId: booking.id,
        status: 'completed'
      },
      transaction
    });

    if (existingPayment) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'This booking has already been paid'
      });
    }

    // Generate payment reference
    const paymentReference = generatePaymentReference();

    // Create payment record
    const payment = await Payment.create({
      paymentReference,
      amount,
      currency,
      paymentMethod,
      paymentProvider,
      customerPhone,
      customerEmail,
      description: `Payment for booking ${bookingReference}`,
      bookingId: booking.id,
      userId,
      status: 'pending'
    }, { transaction });

    // Prepare payment data for service
    const paymentData = {
      paymentReference,
      amount: parseFloat(amount),
      currency,
      paymentMethod,
      paymentProvider,
      customerPhone,
      customerEmail,
      description: payment.description,
      bookingReference
    };

    await transaction.commit();

    // Process payment through service (async)
    try {
      const paymentResult = await paymentService.processPayment(paymentData);

      // Update payment record with result
      await payment.update({
        status: paymentResult.status,
        gatewayTransactionId: paymentResult.transactionId,
        gatewayResponse: paymentResult.gatewayResponse,
        ...(paymentResult.success && paymentResult.status === 'completed' && {
          paidAt: new Date()
        }),
        ...(!paymentResult.success && {
          failedAt: new Date(),
          failureReason: paymentResult.error || 'Payment failed',
          status: 'failed'
        })
      });

      // If payment completed, update booking status
      if (paymentResult.success && paymentResult.status === 'completed') {
        await booking.update({
          status: 'confirmed',
          paymentStatus: 'paid',
          confirmedAt: new Date()
        });
      }

      res.json({
        success: true,
        message: paymentResult.success ? 'Payment initiated successfully' : 'Payment failed',
        data: {
          paymentReference,
          status: paymentResult.status,
          transactionId: paymentResult.transactionId,
          ...(paymentResult.status === 'processing' && {
            message: 'Payment is being processed. You will receive a confirmation shortly.'
          })
        }
      });

    } catch (serviceError) {
      console.error('Payment service error:', serviceError);
      
      // Update payment record with error
      await payment.update({
        status: 'failed',
        failedAt: new Date(),
        failureReason: serviceError.message
      });

      res.status(500).json({
        success: false,
        message: 'Payment processing failed',
        error: serviceError.message
      });
    }

  } catch (error) {
    await transaction.rollback();
    console.error('Initiate payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Check payment status
exports.checkPaymentStatus = async (req, res) => {
  try {
    const { paymentReference } = req.params;

    const payment = await Payment.findOne({
      where: { paymentReference },
      include: [
        {
          model: Booking,
          as: 'booking',
          attributes: ['bookingReference', 'status', 'totalAmount']
        }
      ]
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // If payment is still processing, check with gateway
    if (payment.status === 'processing') {
      try {
        const statusResult = await paymentService.checkPaymentStatus(
          payment.gatewayTransactionId || paymentReference,
          payment.paymentProvider
        );

        // Update payment status if changed
        if (statusResult.status !== payment.status) {
          await payment.update({
            status: statusResult.status,
            ...(statusResult.status === 'completed' && {
              paidAt: new Date()
            }),
            ...(statusResult.status === 'failed' && {
              failedAt: new Date()
            })
          });

          // Update booking if payment completed
          if (statusResult.status === 'completed') {
            await payment.booking.update({
              status: 'confirmed',
              paymentStatus: 'paid',
              confirmedAt: new Date()
            });
          }
        }
      } catch (error) {
        console.error('Payment status check error:', error);
      }
    }

    res.json({
      success: true,
      data: {
        paymentReference: payment.paymentReference,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.paymentMethod,
        paidAt: payment.paidAt,
        booking: payment.booking
      }
    });

  } catch (error) {
    console.error('Check payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get user payment history
exports.getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;

    const whereClause = { userId };
    if (status) {
      whereClause.status = status;
    }

    const offset = (page - 1) * limit;

    const { count, rows: payments } = await Payment.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Booking,
          as: 'booking',
          attributes: ['bookingReference', 'status', 'totalAmount']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: offset,
      attributes: { exclude: ['gatewayResponse'] } // Exclude sensitive data
    });

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalCount: count,
          hasNext: offset + payments.length < count,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Request refund (Admin or User)
exports.requestRefund = async (req, res) => {
  const transaction = await req.app.locals.db.sequelize.transaction();

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { paymentReference } = req.params;
    const { amount, reason, refundMethod = 'original_payment' } = req.body;
    const userId = req.user.id;

    // Find payment
    const payment = await Payment.findOne({
      where: { 
        paymentReference,
        status: 'completed'
      },
      include: [
        { model: Booking, as: 'booking' }
      ],
      transaction
    });

    if (!payment) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Payment not found or not eligible for refund'
      });
    }

    // Check if user owns the payment (unless admin)
    if (req.user.role !== 'admin' && payment.userId !== userId) {
      await transaction.rollback();
      return res.status(403).json({
        success: false,
        message: 'Not authorized to refund this payment'
      });
    }

    // Validate refund amount
    const maxRefundAmount = parseFloat(payment.amount) - parseFloat(payment.refundedAmount);
    if (parseFloat(amount) > maxRefundAmount) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: `Refund amount cannot exceed ${maxRefundAmount} ${payment.currency}`
      });
    }

    // Generate refund reference
    const refundReference = generateRefundReference();

    // Create refund record
    const refund = await PaymentRefund.create({
      refundReference,
      amount,
      reason,
      refundMethod,
      paymentId: payment.id,
      approvedBy: req.user.role === 'admin' ? userId : null,
      ...(req.user.role === 'admin' && { approvedAt: new Date() })
    }, { transaction });

    await transaction.commit();

    // Process refund if auto-approved (admin request)
    if (req.user.role === 'admin') {
      try {
        const refundResult = await paymentService.processRefund({
          refundReference,
          amount: parseFloat(amount),
          originalTransactionId: payment.gatewayTransactionId,
          paymentProvider: payment.paymentProvider,
          reason
        });

        // Update refund record
        await refund.update({
          status: refundResult.status,
          gatewayRefundId: refundResult.refundId,
          gatewayResponse: refundResult.gatewayResponse,
          ...(refundResult.success && {
            processedAt: new Date()
          }),
          ...(!refundResult.success && {
            failedAt: new Date(),
            failureReason: refundResult.error || 'Refund processing failed'
          })
        });

        // Update payment refunded amount if successful
        if (refundResult.success) {
          await payment.update({
            refundedAmount: parseFloat(payment.refundedAmount) + parseFloat(amount),
            refundedAt: new Date()
          });
        }

      } catch (serviceError) {
        console.error('Refund service error:', serviceError);
        await refund.update({
          status: 'failed',
          failedAt: new Date(),
          failureReason: serviceError.message
        });
      }
    }

    res.json({
      success: true,
      message: req.user.role === 'admin' 
        ? 'Refund processed' 
        : 'Refund request submitted for approval',
      data: { 
        refundReference,
        status: refund.status,
        requiresApproval: req.user.role !== 'admin'
      }
    });

  } catch (error) {
    await transaction.rollback();
    console.error('Request refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get refund status
exports.getRefundStatus = async (req, res) => {
  try {
    const { refundReference } = req.params;
    const userId = req.user.id;

    const refund = await PaymentRefund.findOne({
      where: { refundReference },
      include: [
        {
          model: Payment,
          as: 'payment',
          where: req.user.role !== 'admin' ? { userId } : {},
          include: [
            { model: Booking, as: 'booking' }
          ]
        }
      ]
    });

    if (!refund) {
      return res.status(404).json({
        success: false,
        message: 'Refund not found'
      });
    }

    res.json({
      success: true,
      data: {
        refundReference: refund.refundReference,
        amount: refund.amount,
        status: refund.status,
        reason: refund.reason,
        refundMethod: refund.refundMethod,
        processedAt: refund.processedAt,
        createdAt: refund.createdAt
      }
    });

  } catch (error) {
    console.error('Get refund status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Admin: Approve refund
exports.approveRefund = async (req, res) => {
  const transaction = await req.app.locals.db.sequelize.transaction();

  try {
    const { refundReference } = req.params;
    const userId = req.user.id;

    const refund = await PaymentRefund.findOne({
      where: { 
        refundReference,
        status: 'pending'
      },
      include: [
        { model: Payment, as: 'payment' }
      ],
      transaction
    });

    if (!refund) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Refund not found or already processed'
      });
    }

    // Update refund approval
    await refund.update({
      approvedBy: userId,
      approvedAt: new Date(),
      status: 'processing'
    }, { transaction });

    await transaction.commit();

    // Process the refund
    try {
      const refundResult = await paymentService.processRefund({
        refundReference,
        amount: parseFloat(refund.amount),
        originalTransactionId: refund.payment.gatewayTransactionId,
        paymentProvider: refund.payment.paymentProvider,
        reason: refund.reason
      });

      // Update refund status
      await refund.update({
        status: refundResult.status,
        gatewayRefundId: refundResult.refundId,
        gatewayResponse: refundResult.gatewayResponse,
        ...(refundResult.success && {
          processedAt: new Date()
        }),
        ...(!refundResult.success && {
          failedAt: new Date(),
          failureReason: refundResult.error || 'Refund processing failed'
        })
      });

      // Update payment refunded amount if successful
      if (refundResult.success) {
        await refund.payment.update({
          refundedAmount: parseFloat(refund.payment.refundedAmount) + parseFloat(refund.amount),
          refundedAt: new Date()
        });
      }

      res.json({
        success: true,
        message: 'Refund approved and processed',
        data: {
          refundReference,
          status: refund.status
        }
      });

    } catch (serviceError) {
      console.error('Refund processing error:', serviceError);
      await refund.update({
        status: 'failed',
        failedAt: new Date(),
        failureReason: serviceError.message
      });

      res.status(500).json({
        success: false,
        message: 'Refund approval succeeded but processing failed',
        error: serviceError.message
      });
    }

  } catch (error) {
    await transaction.rollback();
    console.error('Approve refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Admin: Get all payments
exports.getAllPayments = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      paymentMethod, 
      paymentProvider,
      startDate,
      endDate
    } = req.query;

    const whereClause = {};
    if (status) whereClause.status = status;
    if (paymentMethod) whereClause.paymentMethod = paymentMethod;
    if (paymentProvider) whereClause.paymentProvider = paymentProvider;

    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) whereClause.createdAt[Op.gte] = new Date(startDate);
      if (endDate) whereClause.createdAt[Op.lte] = new Date(endDate);
    }

    const offset = (page - 1) * limit;

    const { count, rows: payments } = await Payment.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Booking,
          as: 'booking',
          attributes: ['bookingReference', 'status']
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: offset
    });

    // Calculate summary statistics
    const totalAmount = payments.reduce((sum, payment) => {
      if (payment.status === 'completed') {
        return sum + parseFloat(payment.amount);
      }
      return sum;
    }, 0);

    res.json({
      success: true,
      data: {
        payments,
        summary: {
          totalAmount,
          completedPayments: payments.filter(p => p.status === 'completed').length,
          pendingPayments: payments.filter(p => p.status === 'pending').length,
          failedPayments: payments.filter(p => p.status === 'failed').length
        },
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalCount: count,
          hasNext: offset + payments.length < count,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get all payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};