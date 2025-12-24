'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Trips', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      departureDate: {
        type: Sequelize.DATE
      },
      departureTime: {
        type: Sequelize.TIME
      },
      arrivalTime: {
        type: Sequelize.TIME
      },
      price: {
        type: Sequelize.DECIMAL
      },
      availableSeats: {
        type: Sequelize.INTEGER
      },
      busId: {
        type: Sequelize.INTEGER
      },
      routeId: {
        type: Sequelize.INTEGER
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Trips');
  }
};