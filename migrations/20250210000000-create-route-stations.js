'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('RouteStations', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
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
      stationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Stations',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      sequenceOrder: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Order of station in the route (1st, 2nd, 3rd stop, etc.)'
      },
      distanceFromStart: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Distance in km from the starting station'
      },
      travelTimeFromStart: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Travel time in minutes from the starting station'
      },
      fare: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Fare from the starting station to this station'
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

    // Add composite unique index to prevent duplicate route-station combinations
    await queryInterface.addIndex('RouteStations', ['routeId', 'stationId'], {
      unique: true,
      name: 'route_station_unique'
    });

    // Add index for sequence order within a route
    await queryInterface.addIndex('RouteStations', ['routeId', 'sequenceOrder'], {
      unique: true,
      name: 'route_sequence_unique'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('RouteStations');
  }
};