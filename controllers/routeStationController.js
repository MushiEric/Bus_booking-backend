const { Route, Station, RouteStation } = require('../models');
const { Op } = require('sequelize');

// Get all stations for a specific route in sequence order
exports.getRouteStations = async (req, res) => {
  try {
    const { routeId } = req.params;
    
    const routeStations = await RouteStation.findAll({
      where: { routeId },
      include: [{
        model: Station,
        as: 'station',
        attributes: ['id', 'name', 'type', 'location', 'address', 'isTerminal']
      }],
      order: [['sequenceOrder', 'ASC']]
    });

    if (routeStations.length === 0) {
      return res.status(404).json({ message: 'No stations found for this route' });
    }

    res.json({
      status: 'OK',
      data: routeStations
    });
  } catch (error) {
    console.error('Error fetching route stations:', error);
    res.status(500).json({ error: 'Failed to fetch route stations' });
  }
};

// Add a station to a route
exports.addStationToRoute = async (req, res) => {
  try {
    const { routeId } = req.params;
    const { 
      stationId, 
      sequenceOrder, 
      distanceFromStart, 
      travelTimeFromStart, 
      fare 
    } = req.body;

    // Check if route exists
    const route = await Route.findByPk(routeId);
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }

    // Check if station exists
    const station = await Station.findByPk(stationId);
    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }

    // Check if this station is already on this route
    const existingRouteStation = await RouteStation.findOne({
      where: { routeId, stationId }
    });
    
    if (existingRouteStation) {
      return res.status(400).json({ 
        message: 'Station is already part of this route' 
      });
    }

    // Create the route-station relationship
    const routeStation = await RouteStation.create({
      routeId,
      stationId,
      sequenceOrder,
      distanceFromStart,
      travelTimeFromStart,
      fare
    });

    // Return the created relationship with station details
    const createdRouteStation = await RouteStation.findByPk(routeStation.id, {
      include: [{
        model: Station,
        as: 'station'
      }]
    });

    res.status(201).json({
      status: 'OK',
      message: 'Station added to route successfully',
      data: createdRouteStation
    });
  } catch (error) {
    console.error('Error adding station to route:', error);
    res.status(500).json({ error: 'Failed to add station to route' });
  }
};

// Update station details in a route (sequence, fare, etc.)
exports.updateRouteStation = async (req, res) => {
  try {
    const { routeId, stationId } = req.params;
    const updates = req.body;

    const routeStation = await RouteStation.findOne({
      where: { routeId, stationId }
    });

    if (!routeStation) {
      return res.status(404).json({ 
        message: 'Station not found in this route' 
      });
    }

    await routeStation.update(updates);

    const updatedRouteStation = await RouteStation.findOne({
      where: { routeId, stationId },
      include: [{
        model: Station,
        as: 'station'
      }]
    });

    res.json({
      status: 'OK',
      message: 'Route station updated successfully',
      data: updatedRouteStation
    });
  } catch (error) {
    console.error('Error updating route station:', error);
    res.status(500).json({ error: 'Failed to update route station' });
  }
};

// Remove a station from a route
exports.removeStationFromRoute = async (req, res) => {
  try {
    const { routeId, stationId } = req.params;

    const routeStation = await RouteStation.findOne({
      where: { routeId, stationId }
    });

    if (!routeStation) {
      return res.status(404).json({ 
        message: 'Station not found in this route' 
      });
    }

    await routeStation.destroy();

    res.json({
      status: 'OK',
      message: 'Station removed from route successfully'
    });
  } catch (error) {
    console.error('Error removing station from route:', error);
    res.status(500).json({ error: 'Failed to remove station from route' });
  }
};

// Search available boarding/dropping points between two stations
exports.getAvailableStops = async (req, res) => {
  try {
    const { routeId, fromStationId, toStationId } = req.query;

    if (!routeId) {
      return res.status(400).json({ 
        message: 'Route ID is required' 
      });
    }

    // Get all stations on this route
    const routeStations = await RouteStation.findAll({
      where: { routeId },
      include: [{
        model: Station,
        as: 'station'
      }],
      order: [['sequenceOrder', 'ASC']]
    });

    let availableStations = routeStations;

    // If boarding point is specified, filter stations after it
    if (fromStationId) {
      const fromStation = routeStations.find(rs => rs.stationId == fromStationId);
      if (fromStation) {
        availableStations = routeStations.filter(
          rs => rs.sequenceOrder > fromStation.sequenceOrder
        );
      }
    }

    // If dropping point is specified, filter stations before it
    if (toStationId) {
      const toStation = routeStations.find(rs => rs.stationId == toStationId);
      if (toStation) {
        availableStations = availableStations.filter(
          rs => rs.sequenceOrder < toStation.sequenceOrder
        );
      }
    }

    res.json({
      status: 'OK',
      data: {
        routeId,
        availableStops: availableStations
      }
    });
  } catch (error) {
    console.error('Error getting available stops:', error);
    res.status(500).json({ error: 'Failed to get available stops' });
  }
};