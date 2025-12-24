'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      // Get route and station IDs
      const [darMwanzaRoute] = await queryInterface.sequelize.query(`
        SELECT r.id as routeId, dr.name as fromRegion, tr.name as toRegion
        FROM Routes r
        JOIN Regions dr ON r.fromRegionId = dr.id
        JOIN Regions tr ON r.toRegionId = tr.id
        WHERE dr.code = 'DSM' AND tr.code = 'MWZ'
        LIMIT 1
      `);

      const [mwanzaDarRoute] = await queryInterface.sequelize.query(`
        SELECT r.id as routeId, dr.name as fromRegion, tr.name as toRegion
        FROM Routes r
        JOIN Regions dr ON r.fromRegionId = dr.id
        JOIN Regions tr ON r.toRegionId = tr.id
        WHERE dr.code = 'MWZ' AND tr.code = 'DSM'
        LIMIT 1
      `);

      // Get station IDs for Dar es Salaam
      const [darStations] = await queryInterface.sequelize.query(`
        SELECT s.id, s.name
        FROM Stations s
        JOIN Regions r ON s.regionId = r.id
        WHERE r.code = 'DSM'
        ORDER BY s.id
      `);

      // Get station IDs for Mwanza  
      const [mwanzaStations] = await queryInterface.sequelize.query(`
        SELECT s.id, s.name
        FROM Stations s
        JOIN Regions r ON s.regionId = r.id
        WHERE r.code = 'MWZ'
        ORDER BY s.id
      `);

      if (darMwanzaRoute.length > 0 && darStations.length > 0 && mwanzaStations.length > 0) {
        const routeId = darMwanzaRoute[0].routeId;
        
        // Add route stations for Dar to Mwanza route
        await queryInterface.bulkInsert('RouteStations', [
          // Departure stations in Dar es Salaam
          {
            routeId: routeId,
            stationId: darStations.find(s => s.name.includes('Riverside')).id,
            sequenceOrder: 1,
            isPickupPoint: 1,
            isDropoffPoint: 0,
            fare: 0, // Base fare
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            routeId: routeId,
            stationId: darStations.find(s => s.name.includes('Ubungo')).id,
            sequenceOrder: 2,
            isPickupPoint: 1,
            isDropoffPoint: 0,
            fare: 5000, // Small pickup fee
            createdAt: new Date(),
            updatedAt: new Date()
          },
          // Arrival stations in Mwanza
          {
            routeId: routeId,
            stationId: mwanzaStations.find(s => s.name.includes('Usagara')).id,
            sequenceOrder: 3,
            isPickupPoint: 0,
            isDropoffPoint: 1,
            fare: 58000, // Full fare to main terminal
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            routeId: routeId,
            stationId: mwanzaStations.find(s => s.name.includes('Nyegezi')).id,
            sequenceOrder: 4,
            isPickupPoint: 0,
            isDropoffPoint: 1,
            fare: 60000, // Slightly higher for outer station
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ], { ignoreDuplicates: true });
      }

      // Add route stations for return route (Mwanza to Dar)
      if (mwanzaDarRoute.length > 0) {
        const returnRouteId = mwanzaDarRoute[0].routeId;
        
        await queryInterface.bulkInsert('RouteStations', [
          // Departure stations in Mwanza
          {
            routeId: returnRouteId,
            stationId: mwanzaStations.find(s => s.name.includes('Usagara')).id,
            sequenceOrder: 1,
            isPickupPoint: 1,
            isDropoffPoint: 0,
            fare: 0,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            routeId: returnRouteId,
            stationId: mwanzaStations.find(s => s.name.includes('Misungwi')).id,
            sequenceOrder: 2,
            isPickupPoint: 1,
            isDropoffPoint: 0,
            fare: 3000,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          // Arrival stations in Dar es Salaam
          {
            routeId: returnRouteId,
            stationId: darStations.find(s => s.name.includes('Riverside')).id,
            sequenceOrder: 3,
            isPickupPoint: 0,
            isDropoffPoint: 1,
            fare: 58000,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            routeId: returnRouteId,
            stationId: darStations.find(s => s.name.includes('Mwenge')).id,
            sequenceOrder: 4,
            isPickupPoint: 0,
            isDropoffPoint: 1,
            fare: 55000, // Slightly less for Mwenge
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ], { ignoreDuplicates: true });
      }

      console.log('Route-station mappings for Mwanza routes added successfully');
    } catch (error) {
      console.error('Error adding route-station mappings:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    // Remove route-station mappings for Mwanza routes
    await queryInterface.sequelize.query(`
      DELETE rs FROM RouteStations rs
      JOIN Routes r ON rs.routeId = r.id
      JOIN Regions dr ON r.fromRegionId = dr.id OR r.toRegionId = dr.id
      WHERE dr.code = 'MWZ'
    `);
  }
};