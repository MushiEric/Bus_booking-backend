const express = require('express');
const router = express.Router();
const seatController = require('../controllers/seatController');
const { requireAdmin } = require('../middleware/auth');

// Public routes
router.get('/', seatController.getAllSeats);
router.get('/trip/:tripId/seat-map', seatController.getTripSeatMap);

// Protected routes
router.post('/', requireAdmin, seatController.createSeat);
router.get('/:id', seatController.getSeatById);
router.put('/:id', requireAdmin, seatController.updateSeat);
router.delete('/:id', requireAdmin, seatController.deleteSeat);

// Admin route to generate seats for a bus
router.post('/generate/:busId', requireAdmin, seatController.generateBusSeats);

module.exports = router;
