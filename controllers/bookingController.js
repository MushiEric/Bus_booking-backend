const { Booking, BookingPassenger, Trip, Bus, Route, Seat, User } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

// Generate unique booking reference
const generateBookingReference = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `BUS${timestamp}${randomStr}`;
};

// Reserve seats temporarily (15 minutes)
exports.reserveSeats = async (req, res) => {
  try {
    // Log the incoming request data for debugging
    console.log('🪑 [SEAT_RESERVATION] Received seat reservation request:');
    console.log('📦 Body:', JSON.stringify(req.body, null, 2));
    console.log('👤 User:', req.user ? req.user.id : 'No user (guest)');

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ [SEAT_RESERVATION] Validation errors:', JSON.stringify(errors.array(), null, 2));
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { tripId, seatIds, sessionId } = req.body;
    const userId = req.user ? req.user.id : null;
    const reservationId = userId || sessionId || `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Check if trip exists
    const trip = await Trip.findByPk(tripId);
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Check if seats exist and are available
    const seats = await Seat.findAll({
      where: {
        id: seatIds,
        tripId: tripId,
        status: 'available'
      }
    });

    if (seats.length !== seatIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Some seats are not available or do not exist'
      });
    }

    // Reserve seats for 15 minutes
    const reservationTime = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

    await Seat.update(
      {
        status: 'reserved',
        reservedUntil: reservationTime,
        reservedBy: reservationId
      },
      {
        where: {
          id: seatIds
        }
      }
    );

    // Get updated seat information
    const reservedSeats = await Seat.findAll({
      where: { id: seatIds },
      attributes: ['id', 'seatNumber', 'seatType', 'floor', 'row', 'column', 'price']
    });

    res.json({
      success: true,
      message: 'Seats reserved successfully',
      data: {
        seats: reservedSeats,
        reservedUntil: reservationTime,
        reservationDuration: '15 minutes',
        sessionId: reservationId // Return the session ID for guest users
      }
    });

  } catch (error) {
    console.error('Reserve seats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Create booking with passengers
exports.createBooking = async (req, res) => {
  const transaction = await req.app.locals.db.sequelize.transaction();

  try {
    // Log the incoming request data for debugging
    console.log('🔍 [BOOKING_CONTROLLER] Received booking request:');
    console.log('📊 Headers:', JSON.stringify(req.headers, null, 2));
    console.log('📦 Body:', JSON.stringify(req.body, null, 2));
    console.log('👤 User:', req.user ? req.user.id : 'No user (guest)');

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ [BOOKING_CONTROLLER] Validation errors:', JSON.stringify(errors.array(), null, 2));
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { 
      tripId, 
      selectedSeats,
      boardingStationId,
      droppingStationId,
      contactEmail, 
      contactPhone, 
      specialRequests,
      paymentMethod,
      sessionId
    } = req.body;
    const userId = req.user ? req.user.id : null;
    const reservationId = userId || sessionId || `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Convert Flutter format to internal format
    // Create passenger objects from the seat selection
    const passengers = selectedSeats.map((seatNumber, index) => ({
      name: `Passenger ${index + 1}`, // Default name since Flutter doesn't send it
      phone: contactPhone,
      gender: 'other', // Default gender
      seatNumber: seatNumber,
      onboardingStationId: boardingStationId,
      droppingStationId: droppingStationId
    }));

    // Validate trip exists
    const trip = await Trip.findByPk(tripId, {
      include: [
        { model: Bus, as: 'bus' },
        { model: Route, as: 'route' }
      ]
    });

    if (!trip) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Validate seats are available by seat number
    const seatNumbers = selectedSeats;
    const seats = await Seat.findAll({
      where: {
        seatNumber: seatNumbers,
        tripId: tripId,
        status: 'available' // Only check for available seats for now
      },
      transaction
    });

    if (seats.length !== selectedSeats.length) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Some seats are not available or do not exist'
      });
    }

    // Calculate total amount
    const totalAmount = seats.reduce((sum, seat) => {
      return sum + parseFloat(seat.price || trip.price);
    }, 0);

    // Generate booking reference
    const bookingReference = generateBookingReference();

    // Handle empty or invalid email
    const validEmail = contactEmail && contactEmail.trim() && contactEmail.includes('@') 
      ? contactEmail 
      : `booking_${Date.now()}@guest.com`;

    // Create booking
    const booking = await Booking.create({
      bookingReference,
      totalAmount,
      contactEmail: validEmail,
      contactPhone,
      specialRequests,
      paymentMethod,
      userId,
      tripId,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours to complete payment
    }, { transaction });

    // Create booking passengers
    const bookingPassengers = await Promise.all(
      passengers.map((passenger, index) => {
        const seat = seats.find(s => s.seatNumber === passenger.seatNumber);
        return BookingPassenger.create({
          bookingId: booking.id,
          seatId: seat.id,
          name: passenger.name,
          email: validEmail,
          phone: passenger.phone,
          gender: passenger.gender,
          age: 25, // Default age instead of null
          seatNumber: seat.seatNumber,
          fare: seat.price || trip.price,
          onboardingStation: `Station ${passenger.onboardingStationId}`,
          droppingStation: `Station ${passenger.droppingStationId}`
        }, { transaction });
      })
    );

    // Update seats status to booked
    await Seat.update(
      {
        status: 'booked'
      },
      {
        where: { id: seats.map(s => s.id) },
        transaction
      }
    );

    await transaction.commit();

    // Fetch complete booking data
    const completeBooking = await Booking.findByPk(booking.id, {
      include: [
        {
          model: Trip,
          as: 'trip',
          include: [
            { model: Bus, as: 'bus' },
            { model: Route, as: 'route' }
          ]
        },
        {
          model: BookingPassenger,
          as: 'passengers',
          include: [
            { model: Seat, as: 'seat' }
          ]
        }
      ]
    });

    // Clean the response data to avoid null integer issues in Flutter
    const cleanResponseData = (obj) => {
      if (obj === null || obj === undefined) return obj;
      if (Array.isArray(obj)) return obj.map(cleanResponseData);
      if (typeof obj === 'object' && obj.constructor === Object) {
        const cleaned = {};
        for (const [key, value] of Object.entries(obj)) {
          if (value === null) {
            // Convert null to appropriate defaults based on field name
            if (key === 'id' || key === 'tripId' || key === 'userId' || key === 'busId' || 
                key === 'routeId' || key === 'bookingId' || key === 'seatId' || 
                key === 'passengerId' || key === 'fromRegionId' || key === 'toRegionId' ||
                key.endsWith('Id') || key.endsWith('id') || 
                key === 'age' || key === 'capacity') {
              cleaned[key] = 0;
            } else if (key.includes('price') || key.includes('Price') || 
                      key.includes('Amount') || key.includes('amount') || 
                      key === 'fare' || key === 'totalAmount') {
              cleaned[key] = "0.00";
            } else {
              cleaned[key] = value; // Keep other nulls as they are
            }
          } else if (value instanceof Date) {
            // Convert dates to ISO strings for Flutter
            cleaned[key] = value.toISOString();
          } else if (typeof value === 'object') {
            cleaned[key] = cleanResponseData(value);
          } else {
            cleaned[key] = value;
          }
        }
        return cleaned;
      }
      return obj;
    };

    console.log('🧹 [FLUTTER_DEBUG] Raw booking before cleaning:', JSON.stringify(completeBooking.toJSON(), null, 2));
    const cleanedBooking = cleanResponseData(completeBooking.toJSON());
    console.log('🧹 [FLUTTER_DEBUG] Cleaned booking after processing:', JSON.stringify(cleanedBooking, null, 2));

    // Add the fields that Flutter expects
    cleanedBooking.boardingStationId = boardingStationId || 0;
    cleanedBooking.droppingStationId = droppingStationId || 0;
    cleanedBooking.selectedSeats = selectedSeats || [];

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      bookingReference: completeBooking.bookingReference,
      totalAmount: parseFloat(completeBooking.totalAmount).toFixed(2),
      data: { booking: cleanedBooking }
    });

  } catch (error) {
    await transaction.rollback();
    console.error('❌ [BOOKING_CONTROLLER] Create booking error:', error);
    console.error('❌ [BOOKING_CONTROLLER] Error stack:', error.stack);
    
    // More specific error messages
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: error.errors.map(e => ({
          field: e.path,
          message: e.message,
          value: e.value
        }))
      });
    }
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        success: false,
        message: 'Duplicate data error',
        error: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

// Get booking by reference
exports.getBookingByReference = async (req, res) => {
  try {
    const { reference } = req.params;

    const booking = await Booking.findOne({
      where: { bookingReference: reference },
      include: [
        {
          model: Trip,
          as: 'trip',
          include: [
            { model: Bus, as: 'bus' },
            { model: Route, as: 'route' }
          ]
        },
        {
          model: BookingPassenger,
          as: 'passengers',
          include: [
            { model: Seat, as: 'seat' }
          ]
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.json({
      success: true,
      data: { booking }
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get user bookings
exports.getUserBookings = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;

    const whereClause = { userId };
    if (status) {
      whereClause.status = status;
    }

    const offset = (page - 1) * limit;

    const { count, rows: bookings } = await Booking.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Trip,
          as: 'trip',
          include: [
            { model: Bus, as: 'bus' },
            { model: Route, as: 'route' }
          ]
        },
        {
          model: BookingPassenger,
          as: 'passengers'
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: offset
    });

    res.json({
      success: true,
      data: {
        bookings,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalCount: count,
          hasNext: offset + bookings.length < count,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get user bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Cancel booking
exports.cancelBooking = async (req, res) => {
  const transaction = await req.app.locals.db.sequelize.transaction();

  try {
    const { reference } = req.params;
    const { cancellationReason } = req.body;
    const userId = req.user ? req.user.id : null;

    const booking = await Booking.findOne({
      where: { 
        bookingReference: reference,
        ...(userId && { userId }) // If user is logged in, ensure they own the booking
      },
      include: [
        { model: BookingPassenger, as: 'passengers' }
      ],
      transaction
    });

    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.status === 'cancelled') {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled'
      });
    }

    if (booking.status === 'completed') {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel completed booking'
      });
    }

    // Update booking status
    await booking.update({
      status: 'cancelled',
      cancelledAt: new Date(),
      cancellationReason
    }, { transaction });

    // Free up the seats
    const seatIds = booking.passengers.map(p => p.seatId);
    await Seat.update(
      { 
        status: 'available',
        reservedBy: null,
        reservedUntil: null
      },
      { 
        where: { id: seatIds },
        transaction 
      }
    );

    await transaction.commit();

    res.json({
      success: true,
      message: 'Booking cancelled successfully'
    });

  } catch (error) {
    await transaction.rollback();
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Confirm payment (Admin or payment gateway callback)
exports.confirmPayment = async (req, res) => {
  const transaction = await req.app.locals.db.sequelize.transaction();

  try {
    const { reference } = req.params;
    const { paymentReference, amount } = req.body;

    const booking = await Booking.findOne({
      where: { bookingReference: reference },
      transaction
    });

    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.paymentStatus === 'paid') {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Payment already confirmed'
      });
    }

    // Verify amount matches
    if (parseFloat(amount) !== parseFloat(booking.totalAmount)) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Payment amount does not match booking amount'
      });
    }

    // Update booking
    await booking.update({
      status: 'confirmed',
      paymentStatus: 'paid',
      confirmedAt: new Date()
    }, { transaction });

    await transaction.commit();

    res.json({
      success: true,
      message: 'Payment confirmed successfully'
    });

  } catch (error) {
    await transaction.rollback();
    console.error('Confirm payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Clean up expired reservations (utility function)
exports.cleanupExpiredReservations = async () => {
  try {
    const expiredSeats = await Seat.findAll({
      where: {
        status: 'reserved',
        reservedUntil: { [Op.lt]: new Date() }
      }
    });

    if (expiredSeats.length > 0) {
      await Seat.update(
        {
          status: 'available',
          reservedUntil: null,
          reservedBy: null
        },
        {
          where: {
            status: 'reserved',
            reservedUntil: { [Op.lt]: new Date() }
          }
        }
      );

      console.log(`Cleaned up ${expiredSeats.length} expired seat reservations`);
    }

    // Also cleanup expired bookings
    const expiredBookings = await Booking.findAll({
      where: {
        status: 'pending',
        expiresAt: { [Op.lt]: new Date() }
      }
    });

    if (expiredBookings.length > 0) {
      await Booking.update(
        { status: 'expired' },
        {
          where: {
            status: 'pending',
            expiresAt: { [Op.lt]: new Date() }
          }
        }
      );

      console.log(`Expired ${expiredBookings.length} bookings`);
    }

  } catch (error) {
    console.error('Cleanup error:', error);
  }
};