'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      // Create Mwanza region
      await queryInterface.bulkInsert('Regions', [
        {
          name: 'Mwanza',
          code: 'MWZ',
          description: 'Lake Victoria region, commercial hub of northwestern Tanzania',
          isActive: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ], { ignoreDuplicates: true });

      // Get the Mwanza region ID (should be 4 if following sequence)
      const [mwanzaRegion] = await queryInterface.sequelize.query(`
        SELECT id FROM Regions WHERE code = 'MWZ'
      `);
      
      const mwanzaId = mwanzaRegion[0].id;

      // Create Mwanza stations
      await queryInterface.bulkInsert('Stations', [
        {
          name: 'Misungwi Station',
          address: 'Misungwi Area, Mwanza',
          isTerminal: 0,
          regionId: mwanzaId,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Usagara Terminal',
          address: 'Usagara District, Mwanza',
          isTerminal: 1,
          regionId: mwanzaId,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Nyegezi Stand',
          address: 'Nyegezi Area, Mwanza',
          isTerminal: 0,
          regionId: mwanzaId,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ], { ignoreDuplicates: true });

      // Get Dar es Salaam region ID
      const [darRegion] = await queryInterface.sequelize.query(`
        SELECT id FROM Regions WHERE code = 'DSM'
      `);
      
      const darId = darRegion[0].id;

      // Create Dar es Salaam to Mwanza route
      await queryInterface.bulkInsert('Routes', [
        {
          name: 'Dar es Salaam - Mwanza Lake Route',
          fromRegionId: darId,
          toRegionId: mwanzaId,
          distance: 1142, // Approximate distance in km
          travelTime: '14 hours',
          isActive: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Mwanza - Dar es Salaam Lake Route',
          fromRegionId: mwanzaId,
          toRegionId: darId,
          distance: 1142,
          travelTime: '14 hours',
          isActive: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ], { ignoreDuplicates: true });

      console.log('Mwanza region, stations, and routes added successfully');
    } catch (error) {
      console.error('Seeding error:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    // Remove routes first
    await queryInterface.sequelize.query(`
      DELETE FROM Routes WHERE name LIKE '%Mwanza%'
    `);
    
    // Remove stations
    await queryInterface.sequelize.query(`
      DELETE FROM Stations WHERE regionId = (SELECT id FROM Regions WHERE code = 'MWZ')
    `);
    
    // Remove region
    await queryInterface.bulkDelete('Regions', { code: 'MWZ' }, {});
  }
};