'use strict';
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Seats', 'reservedBy', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'User ID or session ID who reserved this seat'
    });

    await queryInterface.addColumn('Seats', 'reservedUntil', {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'When this reservation expires'
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Seats', 'reservedBy');
    await queryInterface.removeColumn('Seats', 'reservedUntil');
  }
};