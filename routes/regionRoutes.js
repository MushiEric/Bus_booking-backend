const express = require('express');
const router = express.Router();
const regionController = require('../controllers/regionController');

// Public routes
router.get('/regions', regionController.getAllRegions);
router.get('/regions/:id', regionController.getRegionById);
router.get('/regions/:regionId/stations', regionController.getRegionStations);

// Protected routes (require authentication)
router.post('/regions', regionController.createRegion);
router.put('/regions/:id', regionController.updateRegion);
router.delete('/regions/:id', regionController.deleteRegion);

module.exports = router;