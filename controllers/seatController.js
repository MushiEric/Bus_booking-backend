const { Seat, Trip, Bus, User } = require('../models');
const { Op } = require('sequelize');

exports.getAllSeats = async (req, res) => {
  try {
    const seats = await Seat.findAll({ include: Trip });
    res.json(seats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch seats' });
  }
};

// Get seat map for a specific trip
exports.getTripSeatMap = async (req, res) => {
  try {
    const { tripId } = req.params;

    // Verify trip exists
    const trip = await Trip.findByPk(tripId, {
      include: [{ model: Bus, as: 'bus' }]
    });

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Get all seats for this trip
    const seats = await Seat.findAll({
      where: { 
        tripId: tripId,
        // Clean up expired reservations first
        [Op.or]: [
          { status: { [Op.ne]: 'reserved' } },
          { 
            status: 'reserved',
            reservedUntil: { [Op.gt]: new Date() }
          }
        ]
      },
      attributes: [
        'id', 'seatNumber', 'status', 'seatType', 'floor', 
        'row', 'column', 'price', 'reservedUntil'
      ],
      order: [['floor', 'ASC'], ['row', 'ASC'], ['column', 'ASC']]
    });

    // Clean up expired reservations
    await Seat.update(
      {
        status: 'available',
        reservedUntil: null,
        reservedBy: null
      },
      {
        where: {
          tripId: tripId,
          status: 'reserved',
          reservedUntil: { [Op.lt]: new Date() }
        }
      }
    );

    // Group seats by floor and row for easy display
    const seatMap = {
      lower: {},
      upper: {}
    };

    seats.forEach(seat => {
      const floor = seat.floor;
      const row = seat.row;

      if (!seatMap[floor][row]) {
        seatMap[floor][row] = [];
      }

      seatMap[floor][row].push({
        id: seat.id,
        seatNumber: seat.seatNumber,
        status: seat.status,
        seatType: seat.seatType,
        column: seat.column,
        price: seat.price,
        isAvailable: seat.status === 'available',
        isReserved: seat.status === 'reserved',
        isBooked: seat.status === 'booked',
        reservedUntil: seat.reservedUntil
      });
    });

    // Sort seats within each row by column
    Object.keys(seatMap).forEach(floor => {
      Object.keys(seatMap[floor]).forEach(row => {
        seatMap[floor][row].sort((a, b) => a.column.localeCompare(b.column));
      });
    });

    res.json({
      success: true,
      data: {
        trip: {
          id: trip.id,
          departureDate: trip.departureDate,
          departureTime: trip.departureTime,
          bus: trip.bus
        },
        seatMap,
        summary: {
          total: seats.length,
          available: seats.filter(s => s.status === 'available').length,
          reserved: seats.filter(s => s.status === 'reserved').length,
          booked: seats.filter(s => s.status === 'booked').length,
          blocked: seats.filter(s => s.status === 'blocked').length
        }
      }
    });

  } catch (error) {
    console.error('Get seat map error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Generate seat layout for a bus (Admin function)
exports.generateBusSeats = async (req, res) => {
  try {
    const { busId } = req.params;
    const { 
      lowerFloorRows = 10, 
      upperFloorRows = 10, 
      seatsPerRow = 4, 
      basePrice = 20.00,
      windowSeatPrice = 25.00 
    } = req.body;

    // Verify bus exists
    const bus = await Bus.findByPk(busId);
    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found'
      });
    }

    // Check if seats already exist for this bus
    const existingSeats = await Seat.count({ where: { busId } });
    if (existingSeats > 0) {
      return res.status(400).json({
        success: false,
        message: 'Seats already exist for this bus'
      });
    }

    const seats = [];
    const columns = ['A', 'B', 'C', 'D', 'E', 'F']; // Adjust based on seatsPerRow

    // Generate lower floor seats
    for (let row = 1; row <= lowerFloorRows; row++) {
      for (let col = 0; col < seatsPerRow; col++) {
        const column = columns[col];
        const seatNumber = `L${row}${column}`;
        const isWindow = col === 0 || col === seatsPerRow - 1;
        const seatType = isWindow ? 'window' : (col === 1 || col === seatsPerRow - 2) ? 'aisle' : 'middle';
        const price = isWindow ? windowSeatPrice : basePrice;

        seats.push({
          busId,
          seatNumber,
          status: 'available',
          seatType,
          floor: 'lower',
          row,
          column,
          price
        });
      }
    }

    // Generate upper floor seats
    for (let row = 1; row <= upperFloorRows; row++) {
      for (let col = 0; col < seatsPerRow; col++) {
        const column = columns[col];
        const seatNumber = `U${row}${column}`;
        const isWindow = col === 0 || col === seatsPerRow - 1;
        const seatType = isWindow ? 'window' : (col === 1 || col === seatsPerRow - 2) ? 'aisle' : 'middle';
        const price = isWindow ? windowSeatPrice : basePrice;

        seats.push({
          busId,
          seatNumber,
          status: 'available',
          seatType,
          floor: 'upper',
          row,
          column,
          price
        });
      }
    }

    // Create seats in database
    const createdSeats = await Seat.bulkCreate(seats);

    res.status(201).json({
      success: true,
      message: 'Bus seats generated successfully',
      data: {
        seatsCreated: createdSeats.length,
        layout: {
          lowerFloorRows,
          upperFloorRows,
          seatsPerRow,
          totalSeats: createdSeats.length
        }
      }
    });

  } catch (error) {
    console.error('Generate bus seats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.createSeat = async (req, res) => {
  try {
    const newSeat = await Seat.create(req.body);
    res.status(201).json(newSeat);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create seat' });
  }
};

exports.getSeatById = async (req, res) => {
  try {
    const seat = await Seat.findByPk(req.params.id, { include: Trip });
    if (!seat) {
      return res.status(404).json({ message: 'Seat not found' });
    }
    res.json(seat);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch seat' });
  }
};

exports.updateSeat = async (req, res) => {
  try {
    const seat = await Seat.findByPk(req.params.id);
    if (!seat) {
      return res.status(404).json({ message: 'Seat not found' });
    }
    await seat.update(req.body);
    res.json(seat);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update seat' });
  }
};

exports.deleteSeat = async (req, res) => {
  try {
    const seat = await Seat.findByPk(req.params.id);
    if (!seat) {
      return res.status(404).json({ message: 'Seat not found' });
    }
    await seat.destroy();
    res.json({ message: 'Seat deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete seat' });
  }
};
