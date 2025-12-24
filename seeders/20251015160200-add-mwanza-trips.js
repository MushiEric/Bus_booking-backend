'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      // First, we need to create some buses if they don't exist
      await queryInterface.bulkInsert('Buses', [
        {
          name: 'Mwanza Express Coach',
          licensePlate: 'T456 MWZ',
          description: 'Luxury coach service to Mwanza with AC and entertainment',
          capacity: 45,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Lake Victoria Liner',
          licensePlate: 'T789 LVL',
          description: 'Comfortable bus service around Lake Victoria region',
          capacity: 50,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ], { ignoreDuplicates: true });

      // Get bus IDs
      const [buses] = await queryInterface.sequelize.query(`
        SELECT id, name FROM Buses 
        WHERE name IN ('Mwanza Express Coach', 'Lake Victoria Liner')
      `);

      // Get route IDs for Dar-Mwanza routes
      const [routes] = await queryInterface.sequelize.query(`
        SELECT r.id, dr.name as fromRegion, tr.name as toRegion
        FROM Routes r
        JOIN Regions dr ON r.fromRegionId = dr.id
        JOIN Regions tr ON r.toRegionId = tr.id
        WHERE (dr.code = 'DSM' AND tr.code = 'MWZ') OR (dr.code = 'MWZ' AND tr.code = 'DSM')
      `);

      const darMwanzaRoute = routes.find(r => r.fromRegion === 'Dar es Salaam');
      const mwanzaDarRoute = routes.find(r => r.fromRegion === 'Mwanza');

      if (buses.length > 0 && darMwanzaRoute && mwanzaDarRoute) {
        // Create trips for the next few days
        const trips = [];
        const baseDate = new Date('2025-10-16');
        
        for (let i = 0; i < 7; i++) { // Create trips for 7 days
          const tripDate = new Date(baseDate);
          tripDate.setDate(baseDate.getDate() + i);
          
          // Dar to Mwanza trips
          trips.push({
            departureDate: tripDate,
            departureTime: '06:00:00',
            arrivalTime: '20:00:00',
            price: 58000,
            availableSeats: 45,
            busId: buses[0].id, // Mwanza Express Coach
            routeId: darMwanzaRoute.id,
            createdAt: new Date(),
            updatedAt: new Date()
          });

          trips.push({
            departureDate: tripDate,
            departureTime: '14:00:00',
            arrivalTime: '04:00:00', // Next day arrival
            price: 55000,
            availableSeats: 50,
            busId: buses[1].id, // Lake Victoria Liner
            routeId: darMwanzaRoute.id,
            createdAt: new Date(),
            updatedAt: new Date()
          });

          // Mwanza to Dar trips
          trips.push({
            departureDate: tripDate,
            departureTime: '07:00:00',
            arrivalTime: '21:00:00',
            price: 58000,
            availableSeats: 45,
            busId: buses[0].id,
            routeId: mwanzaDarRoute.id,
            createdAt: new Date(),
            updatedAt: new Date()
          });

          trips.push({
            departureDate: tripDate,
            departureTime: '15:00:00',
            arrivalTime: '05:00:00', // Next day arrival
            price: 55000,
            availableSeats: 50,
            busId: buses[1].id,
            routeId: mwanzaDarRoute.id,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }

        await queryInterface.bulkInsert('Trips', trips, { ignoreDuplicates: true });

        // Get trip IDs and create seats for each trip
        const [createdTrips] = await queryInterface.sequelize.query(`
          SELECT t.id as tripId, b.capacity
          FROM Trips t
          JOIN Buses b ON t.busId = b.id
          WHERE t.routeId IN (${darMwanzaRoute.id}, ${mwanzaDarRoute.id})
        `);

        // Create seats for each trip
        const seats = [];
        for (const trip of createdTrips) {
          for (let seatNum = 1; seatNum <= trip.capacity; seatNum++) {
            seats.push({
              seatNumber: seatNum.toString().padStart(2, '0'),
              status: 'available',
              tripId: trip.tripId,
              createdAt: new Date(),
              updatedAt: new Date()
            });
          }
        }

        if (seats.length > 0) {
          await queryInterface.bulkInsert('Seats', seats, { ignoreDuplicates: true });
        }
      }

      console.log('Mwanza trips and seats created successfully');
    } catch (error) {
      console.error('Error creating Mwanza trips:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    // Remove seats first
    await queryInterface.sequelize.query(`
      DELETE s FROM Seats s
      JOIN Trips t ON s.tripId = t.id
      JOIN Routes r ON t.routeId = r.id
      JOIN Regions dr ON r.fromRegionId = dr.id OR r.toRegionId = dr.id
      WHERE dr.code = 'MWZ'
    `);

    // Remove trips
    await queryInterface.sequelize.query(`
      DELETE t FROM Trips t
      JOIN Routes r ON t.routeId = r.id
      JOIN Regions dr ON r.fromRegionId = dr.id OR r.toRegionId = dr.id
      WHERE dr.code = 'MWZ'
    `);

    // Remove buses
    await queryInterface.bulkDelete('Buses', {
      name: ['Mwanza Express Coach', 'Lake Victoria Liner']
    }, {});
  }
};