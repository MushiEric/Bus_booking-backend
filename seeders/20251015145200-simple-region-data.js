'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      // Create basic regions
      await queryInterface.bulkInsert('Regions', [
        {
          name: 'Dar es Salaam',
          code: 'DSM',
          description: 'Economic capital of Tanzania',
          isActive: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Arusha',
          code: 'ARU',
          description: 'Northern Tanzania, gateway to safari parks',
          isActive: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Tanga',
          code: 'TNG',
          description: 'Coastal city in northern Tanzania',
          isActive: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ], { ignoreDuplicates: true });

      // Create stations with hardcoded region IDs (will work after regions are created)
      await queryInterface.bulkInsert('Stations', [
        {
          name: 'Riverside Bus Terminal',
          address: 'Riverside Drive, Dar es Salaam',
          isTerminal: 1,
          regionId: 1, // Dar es Salaam
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Mwenge Bus Stand',
          address: 'Mwenge Area, Kinondoni, Dar es Salaam',
          isTerminal: 1,
          regionId: 1, // Dar es Salaam
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Arusha Central Terminal',
          address: 'Central Arusha, Tanzania',
          isTerminal: 1,
          regionId: 2, // Arusha
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Tengeru Station',
          address: 'Tengeru Village, Arusha',
          isTerminal: 0,
          regionId: 2, // Arusha
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Tanga Bus Terminal',
          address: 'Central Tanga, Tanzania',
          isTerminal: 1,
          regionId: 3, // Tanga
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ], { ignoreDuplicates: true });

      // Create basic routes
      await queryInterface.bulkInsert('Routes', [
        {
          name: 'Dar es Salaam - Arusha Express',
          fromRegionId: 1,
          toRegionId: 2,
          distance: 635,
          travelTime: '8 hours',
          isActive: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Dar es Salaam - Tanga Coastal',
          fromRegionId: 1,
          toRegionId: 3,
          distance: 352,
          travelTime: '5 hours',
          isActive: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ], { ignoreDuplicates: true });

      console.log('Region-based data seeded successfully');
    } catch (error) {
      console.error('Seeding error:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('RouteStations', null, {});
    await queryInterface.bulkDelete('Routes', null, {});
    await queryInterface.bulkDelete('Stations', null, {});
    await queryInterface.bulkDelete('Regions', null, {});
  }
};