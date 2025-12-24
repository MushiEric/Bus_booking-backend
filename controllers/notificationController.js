const { Notification, User, Booking, Trip, Route, Station, Payment } = require('../models');
const EmailService = require('../services/emailService');
const SMSService = require('../services/smsService');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

// Create service instances
const emailService = new EmailService();
const smsService = new SMSService();

// Send booking confirmation notification
const sendBookingConfirmation = async (req, res) => {
    try {
        const { bookingId } = req.params;
        
        const booking = await Booking.findOne({
            where: { id: bookingId },
            include: [
                { model: User, as: 'user' },
                { 
                    model: Trip,
                    as: 'trip',
                    include: [
                        {
                            model: Route,
                            as: 'route',
                            include: [
                                { model: Station, as: 'fromStation' },
                                { model: Station, as: 'toStation' }
                            ]
                        }
                    ]
                },
                { model: Payment, as: 'payments' }
            ]
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Prepare template data
        const templateData = {
            customerName: booking.user.firstName,
            bookingReference: booking.bookingReference,
            route: {
                fromLocation: booking.trip.route.fromStation.name,
                toLocation: booking.trip.route.toStation.name
            },
            trip: {
                departureDate: booking.trip.departureDate.toDateString(),
                departureTime: booking.trip.departureTime,
                arrivalTime: booking.trip.arrivalTime
            },
            totalAmount: booking.totalAmount,
            currency: booking.currency,
            seatNumbers: booking.seatNumbers,
            passengerCount: booking.passengerCount,
            paymentStatus: booking.paymentStatus,
            bookingStatus: booking.status,
            companyName: 'Smart Bus Booking',
            year: new Date().getFullYear()
        };

        // Send email and SMS notifications
        let emailSent = false;
        let smsSent = false;

        if (booking.user.email) {
            try {
                await emailService.sendEmail(
                    booking.user.email,
                    'Booking Confirmation - Smart Bus',
                    'booking-confirmation',
                    templateData
                );
                emailSent = true;
            } catch (emailError) {
                console.error('Email sending failed:', emailError);
            }
        }

        if (booking.user.phoneNumber) {
            try {
                await smsService.sendSMS(
                    booking.user.phoneNumber,
                    'booking-confirmation',
                    templateData
                );
                smsSent = true;
            } catch (smsError) {
                console.error('SMS sending failed:', smsError);
            }
        }

        // Log notification in database
        await Notification.create({
            userId: booking.user.id,
            bookingId: booking.id,
            type: 'booking_confirmation',
            channel: emailSent && smsSent ? 'email_sms' : emailSent ? 'email' : smsSent ? 'sms' : 'failed',
            status: (emailSent || smsSent) ? 'sent' : 'failed',
            recipient: booking.user.email || booking.user.phoneNumber,
            subject: 'Booking Confirmation',
            templateData: JSON.stringify(templateData),
            sentAt: (emailSent || smsSent) ? new Date() : null
        });

        return res.status(200).json({
            success: true,
            message: 'Booking confirmation sent successfully',
            data: {
                emailSent,
                smsSent,
                bookingReference: booking.bookingReference
            }
        });

    } catch (error) {
        console.error('Booking confirmation error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to send booking confirmation',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Send payment confirmation notification  
const sendPaymentConfirmation = async (req, res) => {
    try {
        const { paymentId } = req.params;
        
        const payment = await Payment.findOne({
            where: { id: paymentId },
            include: [
                {
                    model: Booking,
                    as: 'booking',
                    include: [
                        { model: User, as: 'user' },
                        {
                            model: Trip,
                            as: 'trip',
                            include: [
                                {
                                    model: Route,
                                    as: 'route',
                                    include: [
                                        { model: Station, as: 'fromStation' },
                                        { model: Station, as: 'toStation' }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            });
        }

        const templateData = {
            customerName: payment.booking.user.firstName,
            bookingReference: payment.booking.bookingReference,
            transactionId: payment.transactionId,
            amount: payment.amount,
            currency: payment.currency,
            paymentMethod: payment.gateway,
            paymentDate: payment.createdAt.toDateString(),
            paymentTime: payment.createdAt.toLocaleTimeString(),
            route: {
                fromLocation: payment.booking.trip.route.fromStation.name,
                toLocation: payment.booking.trip.route.toStation.name
            },
            trip: {
                departureDate: payment.booking.trip.departureDate.toDateString(),
                departureTime: payment.booking.trip.departureTime
            },
            companyName: 'Smart Bus Booking',
            year: new Date().getFullYear()
        };

        let emailSent = false;
        let smsSent = false;

        // Send email and SMS
        if (payment.booking.user.email) {
            try {
                await emailService.sendEmail(
                    payment.booking.user.email,
                    'Payment Confirmation - Smart Bus',
                    'payment-confirmation',
                    templateData
                );
                emailSent = true;
            } catch (emailError) {
                console.error('Email sending failed:', emailError);
            }
        }

        if (payment.booking.user.phoneNumber) {
            try {
                await smsService.sendSMS(
                    payment.booking.user.phoneNumber,
                    'payment-confirmation',
                    templateData
                );
                smsSent = true;
            } catch (smsError) {
                console.error('SMS sending failed:', smsError);
            }
        }

        // Log notification
        await Notification.create({
            userId: payment.booking.user.id,
            bookingId: payment.booking.id,
            paymentId: payment.id,
            type: 'payment_confirmation',
            channel: emailSent && smsSent ? 'email_sms' : emailSent ? 'email' : smsSent ? 'sms' : 'failed',
            status: (emailSent || smsSent) ? 'sent' : 'failed',
            recipient: payment.booking.user.email || payment.booking.user.phoneNumber,
            subject: 'Payment Confirmation',
            templateData: JSON.stringify(templateData),
            sentAt: (emailSent || smsSent) ? new Date() : null
        });

        return res.status(200).json({
            success: true,
            message: 'Payment confirmation sent successfully',
            data: {
                emailSent,
                smsSent,
                transactionId: payment.transactionId
            }
        });

    } catch (error) {
        console.error('Payment confirmation error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to send payment confirmation',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Send trip reminder notification
const sendTripReminder = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const { hoursBeforeDeparture = 24 } = req.body;
        
        const booking = await Booking.findOne({
            where: { id: bookingId },
            include: [
                { model: User, as: 'user' },
                {
                    model: Trip,
                    as: 'trip',
                    include: [
                        {
                            model: Route,
                            as: 'route',
                            include: [
                                { model: Station, as: 'fromStation' },
                                { model: Station, as: 'toStation' }
                            ]
                        }
                    ]
                }
            ]
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        const departureDateTime = new Date(`${booking.trip.departureDate} ${booking.trip.departureTime}`);
        const hoursRemaining = Math.ceil((departureDateTime - new Date()) / (1000 * 60 * 60));

        const templateData = {
            customerName: booking.user.firstName,
            bookingReference: booking.bookingReference,
            hoursRemaining: Math.max(0, hoursRemaining),
            route: {
                fromLocation: booking.trip.route.fromStation.name,
                toLocation: booking.trip.route.toStation.name
            },
            trip: {
                departureDate: booking.trip.departureDate.toDateString(),
                departureTime: booking.trip.departureTime,
                arrivalTime: booking.trip.arrivalTime
            },
            seatNumbers: booking.seatNumbers,
            boardingLocation: booking.trip.route.fromStation.name,
            companyName: 'Smart Bus Booking',
            year: new Date().getFullYear()
        };

        let emailSent = false;
        let smsSent = false;

        // Send notifications
        if (booking.user.email) {
            try {
                await emailService.sendEmail(
                    booking.user.email,
                    'Trip Reminder - Smart Bus',
                    'trip-reminder',
                    templateData
                );
                emailSent = true;
            } catch (emailError) {
                console.error('Email sending failed:', emailError);
            }
        }

        if (booking.user.phoneNumber) {
            try {
                await smsService.sendSMS(
                    booking.user.phoneNumber,
                    'trip-reminder',
                    templateData
                );
                smsSent = true;
            } catch (smsError) {
                console.error('SMS sending failed:', smsError);
            }
        }

        // Log notification
        await Notification.create({
            userId: booking.user.id,
            bookingId: booking.id,
            type: 'trip_reminder',
            channel: emailSent && smsSent ? 'email_sms' : emailSent ? 'email' : smsSent ? 'sms' : 'failed',
            status: (emailSent || smsSent) ? 'sent' : 'failed',
            recipient: booking.user.email || booking.user.phoneNumber,
            subject: 'Trip Reminder',
            templateData: JSON.stringify(templateData),
            sentAt: (emailSent || smsSent) ? new Date() : null,
            scheduledFor: new Date(Date.now() + (hoursBeforeDeparture * 60 * 60 * 1000))
        });

        return res.status(200).json({
            success: true,
            message: 'Trip reminder sent successfully',
            data: {
                emailSent,
                smsSent,
                hoursRemaining,
                bookingReference: booking.bookingReference
            }
        });

    } catch (error) {
        console.error('Trip reminder error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to send trip reminder',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Send payment reminder notification
const sendPaymentReminder = async (req, res) => {
    try {
        const { bookingId } = req.params;
        
        const booking = await Booking.findOne({
            where: { 
                id: bookingId,
                paymentStatus: { [Op.in]: ['pending', 'partial'] }
            },
            include: [
                { model: User, as: 'user' },
                {
                    model: Trip,
                    as: 'trip',
                    include: [
                        {
                            model: Route,
                            as: 'route',
                            include: [
                                { model: Station, as: 'fromStation' },
                                { model: Station, as: 'toStation' }
                            ]
                        }
                    ]
                },
                { model: Payment, as: 'payments' }
            ]
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found or payment already complete'
            });
        }

        const paidAmount = booking.payments
            .filter(p => p.status === 'completed')
            .reduce((sum, p) => sum + parseFloat(p.amount), 0);
        
        const amountDue = booking.totalAmount - paidAmount;
        const paymentDeadline = new Date(booking.createdAt.getTime() + (24 * 60 * 60 * 1000));
        const hoursRemaining = Math.max(0, Math.ceil((paymentDeadline - new Date()) / (1000 * 60 * 60)));
        const minutesRemaining = Math.max(0, Math.ceil((paymentDeadline - new Date()) / (1000 * 60))) % 60;

        const templateData = {
            customerName: booking.user.firstName,
            bookingReference: booking.bookingReference,
            amountDue: amountDue.toFixed(2),
            currency: booking.currency,
            paymentDeadline: paymentDeadline.toLocaleString(),
            hoursRemaining,
            minutesRemaining,
            route: {
                fromLocation: booking.trip.route.fromStation.name,
                toLocation: booking.trip.route.toStation.name
            },
            trip: {
                departureDate: booking.trip.departureDate.toDateString(),
                departureTime: booking.trip.departureTime
            },
            seatNumbers: booking.seatNumbers,
            passengerCount: booking.passengerCount,
            paymentLink: `${process.env.FRONTEND_URL}/payment/${booking.id}`,
            companyName: 'Smart Bus Booking',
            year: new Date().getFullYear()
        };

        let emailSent = false;
        let smsSent = false;

        // Send notifications
        if (booking.user.email) {
            try {
                await emailService.sendEmail(
                    booking.user.email,
                    'Payment Reminder - Smart Bus',
                    'payment-reminder',
                    templateData
                );
                emailSent = true;
            } catch (emailError) {
                console.error('Email sending failed:', emailError);
            }
        }

        if (booking.user.phoneNumber) {
            try {
                await smsService.sendSMS(
                    booking.user.phoneNumber,
                    'payment-reminder',
                    templateData
                );
                smsSent = true;
            } catch (smsError) {
                console.error('SMS sending failed:', smsError);
            }
        }

        // Log notification
        await Notification.create({
            userId: booking.user.id,
            bookingId: booking.id,
            type: 'payment_reminder',
            channel: emailSent && smsSent ? 'email_sms' : emailSent ? 'email' : smsSent ? 'sms' : 'failed',
            status: (emailSent || smsSent) ? 'sent' : 'failed',
            recipient: booking.user.email || booking.user.phoneNumber,
            subject: 'Payment Reminder',
            templateData: JSON.stringify(templateData),
            sentAt: (emailSent || smsSent) ? new Date() : null
        });

        return res.status(200).json({
            success: true,
            message: 'Payment reminder sent successfully',
            data: {
                emailSent,
                smsSent,
                amountDue: amountDue.toFixed(2),
                hoursRemaining,
                bookingReference: booking.bookingReference
            }
        });

    } catch (error) {
        console.error('Payment reminder error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to send payment reminder',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Get notification history for a user
const getUserNotifications = async (req, res) => {
    try {
        const { page = 1, limit = 20, type, status } = req.query;
        const userId = req.user.id;

        const whereCondition = { userId };
        if (type) whereCondition.type = type;
        if (status) whereCondition.status = status;

        const notifications = await Notification.findAndCountAll({
            where: whereCondition,
            order: [['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: (parseInt(page) - 1) * parseInt(limit),
            include: [
                { model: Booking, as: 'booking', attributes: ['bookingReference'] },
                { model: Payment, as: 'payment', attributes: ['transactionId'] }
            ]
        });

        return res.status(200).json({
            success: true,
            message: 'Notifications retrieved successfully',
            data: {
                notifications: notifications.rows,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(notifications.count / parseInt(limit)),
                    totalCount: notifications.count,
                    hasNextPage: parseInt(page) < Math.ceil(notifications.count / parseInt(limit)),
                    hasPrevPage: parseInt(page) > 1
                }
            }
        });

    } catch (error) {
        console.error('Get notifications error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve notifications',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Get notification statistics
const getNotificationStats = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        
        const whereCondition = {};
        if (startDate && endDate) {
            whereCondition.createdAt = {
                [Op.between]: [new Date(startDate), new Date(endDate)]
            };
        }

        const stats = await Notification.findAll({
            where: whereCondition,
            attributes: [
                'type',
                'channel',
                'status',
                [Notification.sequelize.fn('COUNT', Notification.sequelize.col('id')), 'count']
            ],
            group: ['type', 'channel', 'status'],
            raw: true
        });

        // Process stats for better presentation
        const processedStats = {
            byType: {},
            byChannel: {},
            byStatus: {},
            total: 0
        };

        stats.forEach(stat => {
            const count = parseInt(stat.count);
            processedStats.total += count;

            // By type
            if (!processedStats.byType[stat.type]) {
                processedStats.byType[stat.type] = 0;
            }
            processedStats.byType[stat.type] += count;

            // By channel  
            if (!processedStats.byChannel[stat.channel]) {
                processedStats.byChannel[stat.channel] = 0;
            }
            processedStats.byChannel[stat.channel] += count;

            // By status
            if (!processedStats.byStatus[stat.status]) {
                processedStats.byStatus[stat.status] = 0;
            }
            processedStats.byStatus[stat.status] += count;
        });

        return res.status(200).json({
            success: true,
            message: 'Notification statistics retrieved successfully',
            data: processedStats
        });

    } catch (error) {
        console.error('Get notification stats error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve notification statistics',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Resend failed notifications
const resendNotification = async (req, res) => {
    try {
        const { notificationId } = req.params;
        
        const notification = await Notification.findOne({
            where: { id: notificationId },
            include: [
                { model: User, as: 'user' },
                { model: Booking, as: 'booking' },
                { model: Payment, as: 'payment' }
            ]
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        if (notification.status === 'sent') {
            return res.status(400).json({
                success: false,
                message: 'Notification already sent successfully'
            });
        }

        const templateData = JSON.parse(notification.templateData);
        let emailSent = false;
        let smsSent = false;

        // Determine which channels to retry based on original attempt
        const shouldSendEmail = notification.channel.includes('email') && notification.user.email;
        const shouldSendSMS = notification.channel.includes('sms') && notification.user.phoneNumber;

        // Resend email
        if (shouldSendEmail) {
            try {
                const templateName = notification.type.replace('_', '-');
                await emailService.sendEmail(
                    notification.user.email,
                    notification.subject,
                    templateName,
                    templateData
                );
                emailSent = true;
            } catch (emailError) {
                console.error('Email resend failed:', emailError);
            }
        }

        // Resend SMS
        if (shouldSendSMS) {
            try {
                const templateName = notification.type.replace('_', '-');
                await smsService.sendSMS(
                    notification.user.phoneNumber,
                    templateName,
                    templateData
                );
                smsSent = true;
            } catch (smsError) {
                console.error('SMS resend failed:', smsError);
            }
        }

        // Update notification status
        const newStatus = (emailSent || smsSent) ? 'sent' : 'failed';
        const newChannel = emailSent && smsSent ? 'email_sms' : emailSent ? 'email' : smsSent ? 'sms' : 'failed';

        await notification.update({
            status: newStatus,
            channel: newChannel,
            sentAt: (emailSent || smsSent) ? new Date() : null,
            retryCount: (notification.retryCount || 0) + 1
        });

        return res.status(200).json({
            success: true,
            message: 'Notification resend completed',
            data: {
                emailSent,
                smsSent,
                status: newStatus,
                retryCount: notification.retryCount + 1
            }
        });

    } catch (error) {
        console.error('Resend notification error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to resend notification',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

module.exports = {
    sendBookingConfirmation,
    sendPaymentConfirmation,
    sendTripReminder,
    sendPaymentReminder,
    getUserNotifications,
    getNotificationStats,
    resendNotification
};