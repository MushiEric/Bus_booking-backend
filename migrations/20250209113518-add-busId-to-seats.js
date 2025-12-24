'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Check if column already exists before adding
    const tableDescription = await queryInterface.describeTable('Seats');
    if (!tableDescription.busId) {
      await queryInterface.addColumn('Seats', 'busId', {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Buses',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      });
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Seats', 'busId');
  },
};
