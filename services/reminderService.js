const cron = require('node-cron');
const { Booking, Trip, User, Route, Station, Payment, Notification } = require('../models');
const emailService = require('./emailService');
const smsService = require('./smsService');
const { Op } = require('sequelize');

class ReminderService {
    static init() {
        console.log('🔄 Initializing automated reminder service...');
        
        // Schedule payment reminders - runs every hour
        cron.schedule('0 * * * *', async () => {
            console.log('⏰ Running payment reminder check...');
            await this.sendPaymentReminders();
        });

        // Schedule trip reminders - runs every 30 minutes
        cron.schedule('*/30 * * * *', async () => {
            console.log('⏰ Running trip reminder check...');
            await this.sendTripReminders();
        });

        // Schedule booking cancellations for unpaid bookings - runs every hour
        cron.schedule('0 * * * *', async () => {
            console.log('⏰ Running booking cancellation check...');
            await this.cancelUnpaidBookings();
        });

        // Schedule cleanup of old notifications - runs daily at 2 AM
        cron.schedule('0 2 * * *', async () => {
            console.log('🧹 Running notification cleanup...');
            await this.cleanupOldNotifications();
        });

        console.log('✅ Automated reminder service initialized successfully');
    }

    // Send payment reminders for pending bookings
    static async sendPaymentReminders() {
        try {
            const now = new Date();
            const reminderThresholds = [
                { hours: 23, label: '1 hour left' },    // 23 hours after booking (1 hour left)
                { hours: 18, label: '6 hours left' },   // 18 hours after booking (6 hours left)
                { hours: 12, label: '12 hours left' },  // 12 hours after booking (12 hours left)
                { hours: 6, label: '18 hours left' }    // 6 hours after booking (18 hours left)
            ];

            for (const threshold of reminderThresholds) {
                const cutoffTime = new Date(now.getTime() - (threshold.hours * 60 * 60 * 1000));
                const nextCutoffTime = new Date(now.getTime() - ((threshold.hours + 1) * 60 * 60 * 1000));

                const bookingsNeedingReminder = await Booking.findAll({
                    where: {
                        paymentStatus: { [Op.in]: ['pending', 'partial'] },
                        status: 'confirmed',
                        createdAt: {
                            [Op.between]: [nextCutoffTime, cutoffTime]
                        }
                    },
                    include: [
                        { model: User, as: 'user' },
                        {
                            model: Trip,
                            as: 'trip',
                            include: [{
                                model: Route,
                                as: 'route',
                                include: [
                                    { model: Station, as: 'fromStation' },
                                    { model: Station, as: 'toStation' }
                                ]
                            }]
                        },
                        { model: Payment, as: 'payments' }
                    ]
                });

                console.log(`📧 Found ${bookingsNeedingReminder.length} bookings needing payment reminder (${threshold.label})`);

                for (const booking of bookingsNeedingReminder) {
                    // Check if reminder was already sent for this threshold
                    const existingReminder = await Notification.findOne({
                        where: {
                            bookingId: booking.id,
                            type: 'payment_reminder',
                            status: 'sent',
                            createdAt: {
                                [Op.gte]: new Date(now.getTime() - (2 * 60 * 60 * 1000)) // Last 2 hours
                            }
                        }
                    });

                    if (existingReminder) {
                        console.log(`⏭️  Skipping booking ${booking.bookingReference} - reminder already sent`);
                        continue;
                    }

                    await this.sendPaymentReminderNotification(booking, threshold.hours);
                }
            }

        } catch (error) {
            console.error('❌ Payment reminder service error:', error);
        }
    }

    // Send trip reminders before departure
    static async sendTripReminders() {
        try {
            const now = new Date();
            const reminderTimes = [
                { hours: 24, label: '24 hours before' },
                { hours: 6, label: '6 hours before' },
                { hours: 2, label: '2 hours before' }
            ];

            for (const reminderTime of reminderTimes) {
                const targetTime = new Date(now.getTime() + (reminderTime.hours * 60 * 60 * 1000));
                const windowStart = new Date(targetTime.getTime() - (30 * 60 * 1000)); // 30 minutes before
                const windowEnd = new Date(targetTime.getTime() + (30 * 60 * 1000));   // 30 minutes after

                const upcomingTrips = await Trip.findAll({
                    where: {
                        departureDate: {
                            [Op.between]: [
                                windowStart.toISOString().split('T')[0],
                                windowEnd.toISOString().split('T')[0]
                            ]
                        }
                    },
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
                });

                for (const trip of upcomingTrips) {
                    const tripDateTime = new Date(`${trip.departureDate} ${trip.departureTime}`);
                    const hoursUntilDeparture = (tripDateTime - now) / (1000 * 60 * 60);

                    // Check if this is within our reminder window
                    if (Math.abs(hoursUntilDeparture - reminderTime.hours) <= 0.5) {
                        const bookingsForTrip = await Booking.findAll({
                            where: {
                                tripId: trip.id,
                                status: 'confirmed',
                                paymentStatus: 'completed'
                            },
                            include: [{ model: User, as: 'user' }]
                        });

                        console.log(`🚌 Sending ${reminderTime.label} reminders for ${bookingsForTrip.length} bookings on trip ${trip.id}`);

                        for (const booking of bookingsForTrip) {
                            // Check if reminder was already sent for this time period
                            const existingReminder = await Notification.findOne({
                                where: {
                                    bookingId: booking.id,
                                    type: 'trip_reminder',
                                    status: 'sent',
                                    createdAt: {
                                        [Op.gte]: new Date(now.getTime() - (4 * 60 * 60 * 1000)) // Last 4 hours
                                    }
                                }
                            });

                            if (existingReminder) {
                                continue;
                            }

                            await this.sendTripReminderNotification(booking, trip, Math.round(hoursUntilDeparture));
                        }
                    }
                }
            }

        } catch (error) {
            console.error('❌ Trip reminder service error:', error);
        }
    }

    // Cancel unpaid bookings after deadline
    static async cancelUnpaidBookings() {
        try {
            const now = new Date();
            const paymentDeadline = new Date(now.getTime() - (24 * 60 * 60 * 1000)); // 24 hours ago

            const expiredBookings = await Booking.findAll({
                where: {
                    paymentStatus: { [Op.in]: ['pending', 'partial'] },
                    status: 'confirmed',
                    createdAt: {
                        [Op.lte]: paymentDeadline
                    }
                },
                include: [
                    { model: User, as: 'user' },
                    {
                        model: Trip,
                        as: 'trip',
                        include: [{
                            model: Route,
                            as: 'route',
                            include: [
                                { model: Station, as: 'fromStation' },
                                { model: Station, as: 'toStation' }
                            ]
                        }]
                    }
                ]
            });

            console.log(`🚫 Found ${expiredBookings.length} bookings to cancel for non-payment`);

            for (const booking of expiredBookings) {
                await booking.update({
                    status: 'cancelled',
                    cancellationReason: 'Payment not received within deadline',
                    cancelledAt: now
                });

                // Send cancellation notification
                await this.sendCancellationNotification(booking);

                console.log(`❌ Cancelled booking ${booking.bookingReference} for non-payment`);
            }

        } catch (error) {
            console.error('❌ Booking cancellation service error:', error);
        }
    }

    // Cleanup old notifications (older than 90 days)
    static async cleanupOldNotifications() {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - 90);

            const deletedCount = await Notification.destroy({
                where: {
                    createdAt: {
                        [Op.lt]: cutoffDate
                    },
                    status: { [Op.in]: ['sent', 'failed'] }
                }
            });

            console.log(`🧹 Cleaned up ${deletedCount} old notifications`);

        } catch (error) {
            console.error('❌ Notification cleanup error:', error);
        }
    }

    // Helper method to send payment reminder notification
    static async sendPaymentReminderNotification(booking, hoursAfterBooking) {
        try {
            const paidAmount = booking.payments
                .filter(p => p.status === 'completed')
                .reduce((sum, p) => sum + parseFloat(p.amount), 0);
            
            const amountDue = booking.totalAmount - paidAmount;
            const paymentDeadline = new Date(booking.createdAt.getTime() + (24 * 60 * 60 * 1000));
            const hoursRemaining = Math.max(0, Math.ceil((paymentDeadline - new Date()) / (1000 * 60 * 60)));

            const templateData = {
                customerName: booking.user.firstName,
                bookingReference: booking.bookingReference,
                amountDue: amountDue.toFixed(2),
                currency: booking.currency,
                paymentDeadline: paymentDeadline.toLocaleString(),
                hoursRemaining,
                minutesRemaining: Math.max(0, Math.ceil((paymentDeadline - new Date()) / (1000 * 60))) % 60,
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
                paymentLink: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/${booking.id}`,
                companyName: 'Smart Bus Booking',
                year: new Date().getFullYear()
            };

            let emailSent = false;
            let smsSent = false;

            // Send email
            if (booking.user.email) {
                try {
                    await emailService.sendEmail(
                        booking.user.email,
                        'Urgent: Payment Required - Smart Bus',
                        'payment-reminder',
                        templateData
                    );
                    emailSent = true;
                } catch (emailError) {
                    console.error('Payment reminder email failed:', emailError);
                }
            }

            // Send SMS
            if (booking.user.phoneNumber) {
                try {
                    await smsService.sendSMS(
                        booking.user.phoneNumber,
                        'payment-reminder',
                        templateData
                    );
                    smsSent = true;
                } catch (smsError) {
                    console.error('Payment reminder SMS failed:', smsError);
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

            console.log(`💸 Payment reminder sent for booking ${booking.bookingReference} (${hoursRemaining}h remaining)`);

        } catch (error) {
            console.error('Payment reminder notification error:', error);
        }
    }

    // Helper method to send trip reminder notification
    static async sendTripReminderNotification(booking, trip, hoursRemaining) {
        try {
            const templateData = {
                customerName: booking.user.firstName,
                bookingReference: booking.bookingReference,
                hoursRemaining: Math.max(0, hoursRemaining),
                route: {
                    fromLocation: trip.route.fromStation.name,
                    toLocation: trip.route.toStation.name
                },
                trip: {
                    departureDate: trip.departureDate.toDateString(),
                    departureTime: trip.departureTime,
                    arrivalTime: trip.arrivalTime
                },
                seatNumbers: booking.seatNumbers,
                boardingLocation: trip.route.fromStation.name,
                companyName: 'Smart Bus Booking',
                year: new Date().getFullYear()
            };

            let emailSent = false;
            let smsSent = false;

            // Send email
            if (booking.user.email) {
                try {
                    await emailService.sendEmail(
                        booking.user.email,
                        `Trip Reminder: ${hoursRemaining}h remaining - Smart Bus`,
                        'trip-reminder',
                        templateData
                    );
                    emailSent = true;
                } catch (emailError) {
                    console.error('Trip reminder email failed:', emailError);
                }
            }

            // Send SMS
            if (booking.user.phoneNumber) {
                try {
                    await smsService.sendSMS(
                        booking.user.phoneNumber,
                        'trip-reminder',
                        templateData
                    );
                    smsSent = true;
                } catch (smsError) {
                    console.error('Trip reminder SMS failed:', smsError);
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
                sentAt: (emailSent || smsSent) ? new Date() : null
            });

            console.log(`🚌 Trip reminder sent for booking ${booking.bookingReference} (${hoursRemaining}h remaining)`);

        } catch (error) {
            console.error('Trip reminder notification error:', error);
        }
    }

    // Helper method to send cancellation notification
    static async sendCancellationNotification(booking) {
        try {
            const templateData = {
                customerName: booking.user.firstName,
                bookingReference: booking.bookingReference,
                route: {
                    fromLocation: booking.trip.route.fromStation.name,
                    toLocation: booking.trip.route.toStation.name
                },
                trip: {
                    departureDate: booking.trip.departureDate.toDateString(),
                    departureTime: booking.trip.departureTime
                },
                cancellationReason: booking.cancellationReason,
                rebookingLink: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/search`,
                companyName: 'Smart Bus Booking',
                year: new Date().getFullYear()
            };

            // Simple cancellation message for SMS
            const smsMessage = `Your booking ${booking.bookingReference} has been cancelled due to non-payment. You can make a new booking at ${process.env.FRONTEND_URL || 'our website'}. - Smart Bus Booking`;

            let emailSent = false;
            let smsSent = false;

            // Send email (we would need to create a cancellation email template)
            if (booking.user.email) {
                try {
                    await emailService.sendEmail(
                        booking.user.email,
                        'Booking Cancelled - Smart Bus',
                        'booking-cancellation', // We should create this template
                        templateData
                    );
                    emailSent = true;
                } catch (emailError) {
                    console.error('Cancellation email failed:', emailError);
                }
            }

            // Send SMS
            if (booking.user.phoneNumber) {
                try {
                    await smsService.sendRawSMS(booking.user.phoneNumber, smsMessage);
                    smsSent = true;
                } catch (smsError) {
                    console.error('Cancellation SMS failed:', smsError);
                }
            }

            // Log notification
            await Notification.create({
                userId: booking.user.id,
                bookingId: booking.id,
                type: 'booking_cancellation',
                channel: emailSent && smsSent ? 'email_sms' : emailSent ? 'email' : smsSent ? 'sms' : 'failed',
                status: (emailSent || smsSent) ? 'sent' : 'failed',
                recipient: booking.user.email || booking.user.phoneNumber,
                subject: 'Booking Cancelled',
                templateData: JSON.stringify(templateData),
                sentAt: (emailSent || smsSent) ? new Date() : null
            });

            console.log(`❌ Cancellation notification sent for booking ${booking.bookingReference}`);

        } catch (error) {
            console.error('Cancellation notification error:', error);
        }
    }
}

module.exports = ReminderService;