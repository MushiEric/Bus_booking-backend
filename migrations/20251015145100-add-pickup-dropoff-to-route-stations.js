'use strict';
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('RouteStations', 'isPickupPoint', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Whether passengers can board at this station'
    });

    await queryInterface.addColumn('RouteStations', 'isDropoffPoint', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Whether passengers can alight at this station'
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('RouteStations', 'isPickupPoint');
    await queryInterface.removeColumn('RouteStations', 'isDropoffPoint');
  }
};