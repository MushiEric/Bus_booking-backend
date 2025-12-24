'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // Check if userId column exists, if not add it
    const tableDescription = await queryInterface.describeTable('Tickets');
    
    if (!tableDescription.userId) {
      await queryInterface.addColumn('Tickets', 'userId', {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      });
    }

    // Add bookingReference column
    if (!tableDescription.bookingReference) {
      await queryInterface.addColumn('Tickets', 'bookingReference', {
        type: Sequelize.STRING,
        allowNull: true, // We'll set this in the application logic
        unique: true
      });
    }

    // Add bookingStatus column
    if (!tableDescription.bookingStatus) {
      await queryInterface.addColumn('Tickets', 'bookingStatus', {
        type: Sequelize.ENUM('confirmed', 'cancelled', 'completed'),
        defaultValue: 'confirmed',
        allowNull: false
      });
    }
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('Tickets', 'userId');
    await queryInterface.removeColumn('Tickets', 'bookingReference');
    await queryInterface.removeColumn('Tickets', 'bookingStatus');
  }
};
