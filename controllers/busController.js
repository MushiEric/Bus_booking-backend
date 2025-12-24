const { Bus, Trip, Route, Seat, Operator, BusAmenity } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

// Create a new bus (protected - requires operator authentication)
exports.createBus = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const userId = req.user.id;
    const userRole = req.user.role;

    // Verify user has operator role
    if (userRole !== 'operator') {
      return res.status(403).json({
        success: false,
        message: 'Only operators can create buses'
      });
    }

    // Get operator profile
    const operator = await Operator.findOne({
      where: { userId }
    });

    if (!operator) {
      return res.status(404).json({
        success: false,
        message: 'Operator profile not found'
      });
    }

    if (operator.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Operator account must be active to create buses'
      });
    }

    const {
      name,
      licensePlate,
      capacity,
      description,
      busModel,
      busType,
      manufacturer,
      year,
      features
    } = req.body;

    // Check if license plate already exists
    const existingBus = await Bus.findOne({
      where: { licensePlate }
    });

    if (existingBus) {
      return res.status(409).json({
        success: false,
        message: 'Bus with this license plate already exists'
      });
    }

    // Create bus
    const newBus = await Bus.create({
      operatorId: operator.id,
      name,
      licensePlate,
      capacity,
      description,
      busModel,
      busType: busType || 'standard',
      manufacturer,
      year,
      features: Array.isArray(features) ? features : [],
      status: 'active'
    });

    // Auto-generate seats for the bus
    const seats = [];
    for (let i = 1; i <= capacity; i++) {
      seats.push({
        busId: newBus.id,
        seatNumber: i.toString(),
        status: 'available'
      });
    }

    await Seat.bulkCreate(seats);

    // Fetch the created bus with associations
    const busWithDetails = await Bus.findByPk(newBus.id, {
      include: [
        {
          model: Operator,
          as: 'operator',
          attributes: ['id', 'company_name', 'operator_email']
        },
        {
          model: Seat,
          as: 'seats',
          attributes: ['id', 'seatNumber', 'status']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Bus created successfully',
      data: {
        bus: busWithDetails
      }
    });

  } catch (error) {
    console.error('Bus creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during bus creation',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get all buses for the authenticated operator
exports.getOperatorBuses = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    if (userRole !== 'operator') {
      return res.status(403).json({
        success: false,
        message: 'Only operators can access bus listings'
      });
    }

    // Get operator profile
    const operator = await Operator.findOne({
      where: { userId }
    });

    if (!operator) {
      return res.status(404).json({
        success: false,
        message: 'Operator profile not found'
      });
    }

    const { page = 1, limit = 10, status, busType } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = { operatorId: operator.id };
    
    if (status) {
      whereClause.status = status;
    }
    
    if (busType) {
      whereClause.busType = busType;
    }

    const { count, rows: buses } = await Bus.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Seat,
          as: 'seats',
          attributes: ['id', 'seatNumber', 'status']
        },
        {
          model: Trip,
          as: 'trips',
          attributes: ['id', 'departureTime', 'arrivalTime', 'price'],
          limit: 3,
          order: [['departureTime', 'DESC']]
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      message: 'Buses retrieved successfully',
      data: {
        buses,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get operator buses error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get all buses (public endpoint with filters)
exports.getAllBuses = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = 'active', busType, operatorId } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = { status };
    
    if (busType) {
      whereClause.busType = busType;
    }
    
    if (operatorId) {
      whereClause.operatorId = operatorId;
    }

    const { count, rows: buses } = await Bus.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Operator,
          as: 'operator',
          attributes: ['id', 'company_name', 'operator_email', 'operatingRegions']
        },
        {
          model: Seat,
          as: 'seats',
          attributes: ['id', 'seatNumber', 'status']
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      message: 'Buses retrieved successfully',
      data: {
        buses,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all buses error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get bus by ID
exports.getBusById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const bus = await Bus.findByPk(id, {
      include: [
        {
          model: Operator,
          as: 'operator',
          attributes: ['id', 'company_name', 'operator_email', 'contact_phone']
        },
        {
          model: Seat,
          as: 'seats',
          attributes: ['id', 'seatNumber', 'status']
        },
        {
          model: Trip,
          as: 'trips',
          attributes: ['id', 'departureTime', 'arrivalTime', 'price'],
          limit: 5,
          order: [['departureTime', 'DESC']]
        }
      ]
    });
    
    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Bus retrieved successfully',
      data: { bus }
    });
    
  } catch (error) {
    console.error('Get bus by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Update bus (protected - only bus owner)
exports.updateBus = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    if (userRole !== 'operator') {
      return res.status(403).json({
        success: false,
        message: 'Only operators can update buses'
      });
    }

    // Get operator profile
    const operator = await Operator.findOne({
      where: { userId }
    });

    if (!operator) {
      return res.status(404).json({
        success: false,
        message: 'Operator profile not found'
      });
    }

    // Find the bus and verify ownership
    const bus = await Bus.findByPk(id);
    
    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found'
      });
    }

    if (bus.operatorId !== operator.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only update your own buses'
      });
    }

    const {
      name,
      licensePlate,
      capacity,
      description,
      busModel,
      busType,
      manufacturer,
      year,
      features,
      status
    } = req.body;

    // Check if license plate is being changed and if it conflicts
    if (licensePlate && licensePlate !== bus.licensePlate) {
      const existingBus = await Bus.findOne({
        where: { 
          licensePlate,
          id: { [Op.ne]: id }
        }
      });

      if (existingBus) {
        return res.status(409).json({
          success: false,
          message: 'Bus with this license plate already exists'
        });
      }
    }

    // Update bus
    await bus.update({
      name: name || bus.name,
      licensePlate: licensePlate || bus.licensePlate,
      capacity: capacity || bus.capacity,
      description: description !== undefined ? description : bus.description,
      busModel: busModel !== undefined ? busModel : bus.busModel,
      busType: busType || bus.busType,
      manufacturer: manufacturer !== undefined ? manufacturer : bus.manufacturer,
      year: year !== undefined ? year : bus.year,
      features: Array.isArray(features) ? features : bus.features,
      status: status || bus.status
    });

    // If capacity changed, update seats
    if (capacity && capacity !== bus.capacity) {
      // Remove existing seats
      await Seat.destroy({ where: { busId: id } });
      
      // Create new seats
      const seats = [];
      for (let i = 1; i <= capacity; i++) {
        seats.push({
          busId: id,
          seatNumber: i.toString(),
          status: 'available'
        });
      }
      await Seat.bulkCreate(seats);
    }

    // Fetch updated bus with associations
    const updatedBus = await Bus.findByPk(id, {
      include: [
        {
          model: Operator,
          as: 'operator',
          attributes: ['id', 'company_name', 'operator_email']
        },
        {
          model: Seat,
          as: 'seats',
          attributes: ['id', 'seatNumber', 'status']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Bus updated successfully',
      data: { bus: updatedBus }
    });

  } catch (error) {
    console.error('Update bus error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during bus update',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Delete bus (protected - only bus owner)
exports.deleteBus = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    if (userRole !== 'operator') {
      return res.status(403).json({
        success: false,
        message: 'Only operators can delete buses'
      });
    }

    // Get operator profile
    const operator = await Operator.findOne({
      where: { userId }
    });

    if (!operator) {
      return res.status(404).json({
        success: false,
        message: 'Operator profile not found'
      });
    }

    // Find the bus and verify ownership
    const bus = await Bus.findByPk(id);
    
    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found'
      });
    }

    if (bus.operatorId !== operator.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own buses'
      });
    }

    // Check if bus has any trips (for now, we'll just check if trips exist)
    const existingTrips = await Trip.findOne({
      where: {
        busId: id
      }
    });

    if (existingTrips) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete bus with existing trips'
      });
    }

    await bus.destroy();

    res.json({
      success: true,
      message: 'Bus deleted successfully'
    });

  } catch (error) {
    console.error('Delete bus error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during bus deletion',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};









exports.searchAvailableTrips = async (req, res) => {
  try {
    const { from, to, date } = req.query;

    if (!from || !to || !date) {
      return res.status(400).json({ message: 'Missing required parameters: from, to, date' });
    }

    const formattedDate = new Date(date).toISOString().split('T')[0];


    const buses = await Bus.findAll({
      where: { isAvailable: true },
      include: [
        {
          model: Trip,
          as: 'Trips',
          where: Sequelize.and(
            Sequelize.where(Sequelize.fn('DATE', Sequelize.col('Trips.departureDate')), formattedDate),
            { availableSeats: { [Sequelize.Op.gt]: 0 } }  // Filter trips with available seats
          ),
          include: [
            {
              model: Route,
              as: 'Route',
              where: {
                fromLocation: from,
                toLocation: to,
              },
            },
            {
              model: Seat,
              as: 'Seats',
              attributes: ['seatNumber', 'isSold'],  
            },
          ],
        },
      ],
      attributes: ['id', 'busName', 'licensePlate', 'seatCount', 'description', 'isAvailable'],
    });

    if (!buses.length) {
      return res.status(404).json({ message: 'No buses found for the specified criteria' });
    }

    // Return the result
    res.json(buses);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch buses' });
  }
};
