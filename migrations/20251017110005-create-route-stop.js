'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Create RouteStops table for detailed route-stop relationships
    await queryInterface.createTable('RouteStops', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      
      // Route relationship
      routeId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Routes',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Route this stop belongs to'
      },
      
      // Stop details - can reference either station or boarding point
      stationId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Stations',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Station for this stop (if applicable)'
      },
      boardingPointId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'BoardingPoints',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Specific boarding point for this stop (if applicable)'
      },
      
      // Stop sequence and timing
      stop_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Order of this stop in the route (1 = first stop)'
      },
      estimated_arrival_offset: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Minutes from route start time to reach this stop'
      },
      estimated_departure_offset: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Minutes from route start time when departing this stop'
      },
      stop_duration: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 5,
        comment: 'How long the bus stops here (in minutes)'
      },
      
      // Stop type and operations
      stop_type: {
        type: Sequelize.ENUM('origin', 'destination', 'intermediate', 'express'),
        allowNull: false,
        defaultValue: 'intermediate',
        comment: 'Type of stop in the route context'
      },
      operation_type: {
        type: Sequelize.ENUM('boarding_only', 'dropping_only', 'both'),
        allowNull: false,
        defaultValue: 'both',
        comment: 'What operations are allowed at this stop'
      },
      
      // Pricing and distance
      distance_from_origin: {
        type: Sequelize.DECIMAL(8, 2),
        allowNull: true,
        comment: 'Distance in kilometers from the route origin'
      },
      cumulative_distance: {
        type: Sequelize.DECIMAL(8, 2),
        allowNull: true,
        comment: 'Total distance traveled to reach this stop'
      },
      base_fare_from_origin: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Base fare from route origin to this stop'
      },
      
      // Operational status
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Whether this stop is currently operational'
      },
      is_express_stop: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether express services stop here'
      },
      is_night_stop: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Whether night services include this stop'
      },
      
      // Capacity and restrictions
      max_boarding_capacity: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Maximum passengers that can board at this stop'
      },
      wheelchair_accessible: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether the stop is wheelchair accessible'
      },
      
      // Special conditions
      conditions: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Special conditions for this stop (weather, traffic, etc.)'
      },
      special_instructions: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Special instructions for drivers or passengers'
      },
      
      // Administrative
      last_updated_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'User who last updated this stop information'
      },
      
      // Timestamps
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    // Add indexes for performance
    await queryInterface.addIndex('RouteStops', ['routeId'], {
      name: 'idx_route_stops_route'
    });

    await queryInterface.addIndex('RouteStops', ['stationId'], {
      name: 'idx_route_stops_station'
    });

    await queryInterface.addIndex('RouteStops', ['boardingPointId'], {
      name: 'idx_route_stops_boarding_point'
    });

    await queryInterface.addIndex('RouteStops', ['routeId', 'stop_order'], {
      unique: true,
      name: 'idx_route_stops_route_order'
    });

    await queryInterface.addIndex('RouteStops', ['stop_type'], {
      name: 'idx_route_stops_type'
    });

    await queryInterface.addIndex('RouteStops', ['is_active'], {
      name: 'idx_route_stops_active'
    });

    await queryInterface.addIndex('RouteStops', ['routeId', 'is_active'], {
      name: 'idx_route_stops_route_active'
    });

    // Note: Check constraint validation will be handled at the model level
    console.log('RouteStops table created successfully. Location validation handled by model.');
  },

  async down(queryInterface, Sequelize) {
    // Remove indexes
    await queryInterface.removeIndex('RouteStops', 'idx_route_stops_route_active');
    await queryInterface.removeIndex('RouteStops', 'idx_route_stops_active');
    await queryInterface.removeIndex('RouteStops', 'idx_route_stops_type');
    await queryInterface.removeIndex('RouteStops', 'idx_route_stops_route_order');
    await queryInterface.removeIndex('RouteStops', 'idx_route_stops_boarding_point');
    await queryInterface.removeIndex('RouteStops', 'idx_route_stops_station');
    await queryInterface.removeIndex('RouteStops', 'idx_route_stops_route');
    
    // Drop table
    await queryInterface.dropTable('RouteStops');
  }
};