'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Remove the old routeId column since we're using the junction table now
    await queryInterface.removeColumn('Stations', 'routeId');
    
    // Add new columns to the Station table
    await queryInterface.addColumn('Stations', 'location', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'City or area where the station is located'
    });

    await queryInterface.addColumn('Stations', 'address', {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Full address of the station'
    });

    await queryInterface.addColumn('Stations', 'isTerminal', {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
      comment: 'Whether this is a main terminal or just a stop'
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove the new columns
    await queryInterface.removeColumn('Stations', 'location');
    await queryInterface.removeColumn('Stations', 'address');
    await queryInterface.removeColumn('Stations', 'isTerminal');
    
    // Add back the old routeId column
    await queryInterface.addColumn('Stations', 'routeId', {
      type: Sequelize.INTEGER,
      allowNull: true
    });
  }
};