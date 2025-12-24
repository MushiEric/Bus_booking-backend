const express = require('express');
const router = express.Router();
const routeStationController = require('../controllers/routeStationController');
const { authenticateToken } = require('../middleware/auth');

// Get all stations for a specific route (public - for trip search)
router.get('/route/:routeId/stations', routeStationController.getRouteStations);

// Get available boarding/dropping points (public - for trip booking)
router.get('/available-stops', routeStationController.getAvailableStops);

// Admin routes (require authentication)
router.post('/route/:routeId/stations', authenticateToken, routeStationController.addStationToRoute);
router.put('/route/:routeId/stations/:stationId', authenticateToken, routeStationController.updateRouteStation);
router.delete('/route/:routeId/stations/:stationId', authenticateToken, routeStationController.removeStationFromRoute);

module.exports = router;