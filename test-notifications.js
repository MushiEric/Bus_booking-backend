// Simple notification test script
const EmailService = require('./services/emailService');
const SMSService = require('./services/smsService');

// Create service instances
const emailService = new EmailService();
const smsService = new SMSService();

async function testNotificationServices() {
    console.log('🧪 Testing Notification Services...\n');
    
    // Test data
    const testData = {
        customerName: 'Eric Prosper',
        bookingReference: 'BK-TEST-001',
        route: {
            fromLocation: 'Dar es Salaam',
            toLocation: 'Arusha'
        },
        trip: {
            departureDate: '2025-10-16',
            departureTime: '08:00:00',
            arrivalTime: '16:00:00'
        },
        totalAmount: 25000,
        currency: 'TZS',
        seatNumbers: '1, 2',
        passengerCount: 1,
        paymentStatus: 'pending',
        bookingStatus: 'confirmed',
        companyName: 'Smart Bus Booking',
        year: new Date().getFullYear()
    };

    // Test Email Service
    console.log('📧 Testing Email Service...');
    try {
        const emailResult = await emailService.sendEmail({
            to: 'ericprosper5@gmail.com',
            subject: 'Test Booking Confirmation - Smart Bus',
            templateName: 'booking-confirmation',
            templateData: testData
        });
        console.log('✅ Email Service: SUCCESS');
        console.log('📧 Email sent successfully!');
    } catch (emailError) {
        console.log('❌ Email Service: FAILED');
        console.log('Error:', emailError.message);
    }

    console.log('\n📱 Testing SMS Service...');
    try {
        const smsMessage = `Hello ${testData.customerName}! Your bus booking is CONFIRMED. Reference: ${testData.bookingReference}. Route: ${testData.route.fromLocation} to ${testData.route.toLocation}. Date: ${testData.trip.departureDate} at ${testData.trip.departureTime}. Have a great trip! - ${testData.companyName}`;
        
        const smsResult = await smsService.sendSMS({
            to: '+255712345678',
            message: smsMessage
        });
        console.log('✅ SMS Service: SUCCESS');
        console.log('📱 SMS sent successfully!');
    } catch (smsError) {
        console.log('❌ SMS Service: FAILED');
        console.log('Error:', smsError.message);
    }

    console.log('\n🎉 Notification Service Test Complete!');
}

// Run the test
testNotificationServices().catch(console.error);