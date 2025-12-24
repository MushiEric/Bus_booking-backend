'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Add invitation token fields to Operators table
    await queryInterface.addColumn('Operators', 'invitationToken', {
      type: Sequelize.STRING,
      allowNull: true
    });

    await queryInterface.addColumn('Operators', 'invitationExpires', {
      type: Sequelize.DATE,
      allowNull: true
    });

    // Allow password to be null (until registration is completed)
    await queryInterface.changeColumn('Operators', 'password', {
      type: Sequelize.STRING,
      allowNull: true
    });

    // Add indexes
    await queryInterface.addIndex('Operators', ['invitationToken']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('Operators', ['invitationToken']);
    await queryInterface.removeColumn('Operators', 'invitationExpires');
    await queryInterface.removeColumn('Operators', 'invitationToken');
    
    // Revert password to not null
    await queryInterface.changeColumn('Operators', 'password', {
      type: Sequelize.STRING,
      allowNull: false
    });
  }
};