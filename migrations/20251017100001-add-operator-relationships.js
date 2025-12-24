'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Add operatorId to Buses table
    await queryInterface.addColumn('Buses', 'operatorId', {
      type: Sequelize.INTEGER,
      allowNull: true, // Allow null for existing buses
      references: {
        model: 'Operators',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    // Add operatorId to Trips table
    await queryInterface.addColumn('Trips', 'operatorId', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'Operators',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    // Create OperatorRoutes junction table
    await queryInterface.createTable('OperatorRoutes', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      operatorId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Operators',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      routeId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Routes',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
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
    await queryInterface.addIndex('Buses', ['operatorId']);
    await queryInterface.addIndex('Trips', ['operatorId']);
    await queryInterface.addIndex('OperatorRoutes', ['operatorId']);
    await queryInterface.addIndex('OperatorRoutes', ['routeId']);
    await queryInterface.addIndex('OperatorRoutes', ['operatorId', 'routeId'], { unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('OperatorRoutes');
    await queryInterface.removeColumn('Trips', 'operatorId');
    await queryInterface.removeColumn('Buses', 'operatorId');
  }
};