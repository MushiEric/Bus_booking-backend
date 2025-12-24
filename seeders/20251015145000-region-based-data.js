'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Create regions first
    await queryInterface.bulkInsert('Regions', [
      {
        name: 'Dar es Salaam',
        code: 'DSM',
        description: 'Economic capital of Tanzania',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Arusha',
        code: 'ARU',
        description: 'Northern Tanzania, gateway to safari parks',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Tanga',
        code: 'TNG',
        description: 'Coastal city in northern Tanzania',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Mwanza',
        code: 'MWZ',
        description: 'Lake Victoria region',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Dodoma',
        code: 'DOD',
        description: 'Capital city of Tanzania',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], { returning: true });

    // Create region-specific stations
    await queryInterface.bulkInsert('Stations', [
      // Dar es Salaam stations
      {
        name: 'Riverside Bus Terminal',
        address: 'Riverside Drive, Dar es Salaam',
        isTerminal: true,
        regionId: 1,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Mwenge Bus Stand',
        address: 'Mwenge Area, Kinondoni, Dar es Salaam',
        isTerminal: true,
        regionId: 1,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Makumbusho Station',
        address: 'Makumbusho Village, Dar es Salaam',
        isTerminal: false,
        regionId: 1,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Ubungo Bus Terminal',
        address: 'Ubungo District, Dar es Salaam',
        isTerminal: true,
        regionId: 1,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // Arusha stations  
      {
        name: 'Arusha Central Terminal',
        address: 'Central Arusha, Tanzania',
        isTerminal: true,
        regionId: 2,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Tengeru Station',
        address: 'Tengeru Village, Arusha',
        isTerminal: false,
        regionId: 2,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Makao Mapya',
        address: 'Makao Mapya Area, Arusha',
        isTerminal: false,
        regionId: 2,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Ngulelo Station',
        address: 'Ngulelo Village, Arusha',
        isTerminal: false,
        regionId: 2,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Avic Town',
        address: 'Avic Town, Arusha',
        isTerminal: false,
        regionId: 2,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // Tanga stations
      {
        name: 'Tanga Bus Terminal',
        address: 'Central Tanga, Tanzania',
        isTerminal: true,
        regionId: 3,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Tanga Port Station',
        address: 'Port Area, Tanga',
        isTerminal: false,
        regionId: 3,
        operatorId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});

    // Create region-based routes
    await queryInterface.bulkInsert('Routes', [
      {
        id: 1,
        name: 'Dar es Salaam - Arusha Express',
        fromRegionId: 1,
        toRegionId: 2,
        distance: 635,
        travelTime: '8 hours',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 2,
        name: 'Dar es Salaam - Tanga Coastal',
        fromRegionId: 1,
        toRegionId: 3,
        distance: 352,
        travelTime: '5 hours',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 3,
        name: 'Arusha - Dar es Salaam Express',
        fromRegionId: 2,
        toRegionId: 1,
        distance: 635,
        travelTime: '8 hours',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});

    // Create route-station mappings for the Dar - Arusha route
    await queryInterface.bulkInsert('RouteStations', [
      // Dar to Arusha route stations
      {
        routeId: 1,
        stationId: 1, // Riverside Terminal (departure)
        sequenceOrder: 1,
        isPickupPoint: true,
        isDropoffPoint: false,
        fare: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        routeId: 1,
        stationId: 2, // Mwenge (pickup)
        sequenceOrder: 2,
        isPickupPoint: true,
        isDropoffPoint: false,
        fare: 5000,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        routeId: 1,
        stationId: 5, // Arusha Central (arrival)
        sequenceOrder: 3,
        isPickupPoint: false,
        isDropoffPoint: true,
        fare: 35000,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // Dar to Tanga route stations  
      {
        routeId: 2,
        stationId: 1, // Riverside Terminal (departure)
        sequenceOrder: 1,
        isPickupPoint: true,
        isDropoffPoint: false,
        fare: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        routeId: 2,
        stationId: 10, // Tanga Terminal (arrival)
        sequenceOrder: 2,
        isPickupPoint: false,
        isDropoffPoint: true,
        fare: 22000,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // Arusha to Dar route stations
      {
        routeId: 3,
        stationId: 5, // Arusha Central (departure)
        sequenceOrder: 1,
        isPickupPoint: true,
        isDropoffPoint: false,
        fare: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        routeId: 3,
        stationId: 1, // Riverside Terminal (arrival)
        sequenceOrder: 2,
        isPickupPoint: false,
        isDropoffPoint: true,
        fare: 35000,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('RouteStations', null, {});
    await queryInterface.bulkDelete('Routes', null, {});
    await queryInterface.bulkDelete('Stations', null, {});
    await queryInterface.bulkDelete('Regions', null, {});
  }
};