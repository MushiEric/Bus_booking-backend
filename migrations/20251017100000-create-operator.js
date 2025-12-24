'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Operators', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      companyName: {
        type: Sequelize.STRING,
        allowNull: false
      },
      businessLicense: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      email: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      password: {
        type: Sequelize.STRING,
        allowNull: false
      },
      contactPhone: {
        type: Sequelize.STRING,
        allowNull: false
      },
      contactAddress: {
        type: Sequelize.TEXT
      },
      operatingRegions: {
        type: Sequelize.JSON, // Array of region IDs they can operate in
        defaultValue: []
      },
      status: {
        type: Sequelize.ENUM('pending', 'active', 'suspended', 'inactive'),
        defaultValue: 'pending'
      },
      verifiedAt: {
        type: Sequelize.DATE
      },
      lastLoginAt: {
        type: Sequelize.DATE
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

    // Add indexes
    await queryInterface.addIndex('Operators', ['email']);
    await queryInterface.addIndex('Operators', ['businessLicense']);
    await queryInterface.addIndex('Operators', ['status']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Operators');
  }
};