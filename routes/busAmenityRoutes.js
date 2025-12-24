const express = require('express');
const router = express.Router();
const busAmenityController = require('../controllers/busAmenityController');
const { authenticateToken } = require('../middleware/auth');

// Public routes (for viewing amenities)
router.get('/amenities', busAmenityController.getAllAmenities);
router.get('/buses/:busId/amenities', busAmenityController.getBusAmenities);

// Protected routes (require authentication)
router.use(authenticateToken);

// Amenity management (admin/operator only in a real system)
router.post('/amenities', busAmenityController.createAmenity);
router.put('/amenities/:id', busAmenityController.updateAmenity);
router.delete('/amenities/:id', busAmenityController.deleteAmenity);

// Bus-Amenity mapping
router.post('/bus-amenities', busAmenityController.addAmenityToBus);
router.delete('/buses/:busId/amenities/:amenityId', busAmenityController.removeAmenityFromBus);
router.put('/buses/:busId/amenities/:amenityId', busAmenityController.updateBusAmenity);

module.exports = router;