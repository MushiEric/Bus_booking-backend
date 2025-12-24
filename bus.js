require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./models');
const authRoutes = require('./routes/authRoutes');
const operatorRoutes = require('./routes/operatorRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const paymentSimulationRoutes = require('./routes/paymentSimulationRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const passengerRoutes = require('./routes/passengerRoutes');
const busRoutes = require('./routes/busRoutes');
const routeRoutes = require('./routes/routeRoutes');
const seatRoutes = require('./routes/seatRoutes');
const stationRoutes = require('./routes/stationRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const tripRoutes = require('./routes/tripRoutes');
const routeStationRoutes = require('./routes/routeStationRoutes');
const busAmenityRoutes = require('./routes/busAmenityRoutes');
const regionRoutes = require('./routes/regionRoutes');


const app = express();
app.use(cors());
app.use(express.json());

// Make database available to controllers
app.locals.db = db;

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Bus Booking API is running!',
    timestamp: new Date().toISOString()
  });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Operator routes
app.use('/api/operators', operatorRoutes);

// Booking routes
app.use('/api/bookings', bookingRoutes);

// Payment routes
app.use('/api/payments', paymentRoutes);

// Payment simulation routes
app.use('/api/payment-simulation', paymentSimulationRoutes);

// Webhook routes (no auth required)
app.use('/webhooks', webhookRoutes);

// Notification routes
app.use('/api/notifications', notificationRoutes);

// Other routes
app.use('/api/passengers', passengerRoutes);
app.use('/api/buses', busRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/seats', seatRoutes);
app.use('/api/stations', stationRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/route-stations', routeStationRoutes);
app.use('/api', busAmenityRoutes);
app.use('/api', regionRoutes);


const PORT = process.env.PORT || 8000;
db.sequelize.sync().then(() => {
  app.listen(PORT, () => {
    console.log(`🚌 Bus Booking API Server running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
    
    // Start cleanup service for expired reservations
    const bookingController = require('./controllers/bookingController');
    setInterval(() => {
      bookingController.cleanupExpiredReservations();
    }, 5 * 60 * 1000); // Run every 5 minutes
    
    console.log('🧹 Cleanup service started for expired reservations');
    
    // Initialize automated reminder service
    const reminderService = require('./services/reminderService');
    reminderService.init();
  });
});
