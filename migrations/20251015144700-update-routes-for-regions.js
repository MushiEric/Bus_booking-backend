'use strict';
module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add new columns for region-based routing
    await queryInterface.addColumn('Routes', 'name', {
      type: Sequelize.STRING,
      allowNull: true, // Make nullable initially
      comment: 'Route name e.g., "Dar es Salaam - Arusha Express"'
    });

    await queryInterface.addColumn('Routes', 'fromRegionId', {
      type: Sequelize.INTEGER,
      allowNull: true, // Make nullable initially
      references: {
        model: 'Regions',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT'
    });

    await queryInterface.addColumn('Routes', 'toRegionId', {
      type: Sequelize.INTEGER,
      allowNull: true, // Make nullable initially
      references: {
        model: 'Regions',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT'
    });

    await queryInterface.addColumn('Routes', 'isActive', {
      type: Sequelize.BOOLEAN,
      defaultValue: true
    });

    // Update existing routes with default values
    await queryInterface.sequelize.query(`
      UPDATE Routes 
      SET name = CONCAT(fromLocation, ' - ', toLocation),
          fromRegionId = 1,
          toRegionId = 2
      WHERE name IS NULL
    `);

    // Now make the columns NOT NULL
    await queryInterface.changeColumn('Routes', 'name', {
      type: Sequelize.STRING,
      allowNull: false,
      comment: 'Route name e.g., "Dar es Salaam - Arusha Express"'
    });

    await queryInterface.changeColumn('Routes', 'fromRegionId', {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: 'Regions',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT'
    });

    await queryInterface.changeColumn('Routes', 'toRegionId', {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: 'Regions',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT'
    });

    // Remove old location-based columns
    try {
      await queryInterface.removeColumn('Routes', 'fromLocation');
      await queryInterface.removeColumn('Routes', 'toLocation');
    } catch (error) {
      console.log('Location columns may not exist, skipping removal');
    }
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Routes', 'name');
    await queryInterface.removeColumn('Routes', 'fromRegionId');
    await queryInterface.removeColumn('Routes', 'toRegionId');
    await queryInterface.removeColumn('Routes', 'isActive');
    
    await queryInterface.addColumn('Routes', 'fromLocation', {
      type: Sequelize.STRING
    });
    await queryInterface.addColumn('Routes', 'toLocation', {
      type: Sequelize.STRING
    });
  }
};