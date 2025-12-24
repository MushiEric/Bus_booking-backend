'use strict';
module.exports = {
  up: async (queryInterface, Sequelize) => {
    // First, add regionId as nullable
    await queryInterface.addColumn('Stations', 'regionId', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'Regions',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT'
    });

    // Add operatorId to stations (optional)
    await queryInterface.addColumn('Stations', 'operatorId', {
      type: Sequelize.INTEGER,
      allowNull: true,
      comment: 'Bus operator that owns/operates this station'
    });

    // Update existing stations with default region (if any exist)
    // We'll set them to region 1 (Dar es Salaam) temporarily
    await queryInterface.sequelize.query(`
      UPDATE Stations SET regionId = 1 WHERE regionId IS NULL
    `);

    // Now make regionId NOT NULL
    await queryInterface.changeColumn('Stations', 'regionId', {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: 'Regions',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT'
    });

    // Remove old location column from stations (if exists)
    try {
      await queryInterface.removeColumn('Stations', 'location');
    } catch (error) {
      console.log('Location column does not exist, skipping removal');
    }
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Stations', 'regionId');
    await queryInterface.removeColumn('Stations', 'operatorId');
    await queryInterface.addColumn('Stations', 'location', {
      type: Sequelize.STRING
    });
  }
};