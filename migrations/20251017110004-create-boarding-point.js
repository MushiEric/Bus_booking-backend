'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Create BoardingPoints table for granular stop management
    await queryInterface.createTable('BoardingPoints', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      
      // Basic identification
      name: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Name of the boarding point'
      },
      code: {
        type: Sequelize.STRING(15),
        allowNull: false,
        unique: true,
        comment: 'Unique identifier for the boarding point'
      },
      
      // Point type and status
      point_type: {
        type: Sequelize.ENUM('boarding', 'dropping', 'both'),
        allowNull: false,
        defaultValue: 'both',
        comment: 'Whether passengers can board, drop, or both'
      },
      status: {
        type: Sequelize.ENUM('active', 'inactive', 'maintenance', 'temporary'),
        allowNull: false,
        defaultValue: 'active',
        comment: 'Current operational status'
      },
      
      // Location details
      address: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Physical address of the boarding point'
      },
      landmark: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Nearby landmark for easier identification'
      },
      latitude: {
        type: Sequelize.DECIMAL(10, 8),
        allowNull: true,
        comment: 'GPS latitude for precise location'
      },
      longitude: {
        type: Sequelize.DECIMAL(11, 8),
        allowNull: true,
        comment: 'GPS longitude for precise location'
      },
      
      // Relationships
      stationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Stations',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Parent station that contains this boarding point'
      },
      operatorId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Operators',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'Operator that manages this boarding point'
      },
      
      // Operational information
      platform_number: {
        type: Sequelize.STRING(10),
        allowNull: true,
        comment: 'Platform or bay number within the station'
      },
      capacity: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 1,
        comment: 'Number of buses that can be accommodated simultaneously'
      },
      estimated_boarding_time: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 5,
        comment: 'Estimated time in minutes for boarding/dropping operations'
      },
      
      // Accessibility and facilities
      accessibility_features: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: {
          wheelchair_accessible: false,
          covered_waiting_area: false,
          seating_available: false,
          lighting: false,
          security_camera: false
        },
        comment: 'Accessibility and facility features available'
      },
      
      // Contact and management
      contact_person: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Contact person for this boarding point'
      },
      contact_phone: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'Contact phone number'
      },
      
      // Administrative
      instructions: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Special instructions for passengers or drivers'
      },
      verified_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'When this boarding point was last verified'
      },
      verified_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'User who verified this boarding point'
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

    // Add indexes for better performance
    await queryInterface.addIndex('BoardingPoints', ['code'], {
      unique: true,
      name: 'idx_boarding_points_code'
    });

    await queryInterface.addIndex('BoardingPoints', ['stationId'], {
      name: 'idx_boarding_points_station'
    });

    await queryInterface.addIndex('BoardingPoints', ['operatorId'], {
      name: 'idx_boarding_points_operator'
    });

    await queryInterface.addIndex('BoardingPoints', ['status'], {
      name: 'idx_boarding_points_status'
    });

    await queryInterface.addIndex('BoardingPoints', ['point_type'], {
      name: 'idx_boarding_points_type'
    });

    await queryInterface.addIndex('BoardingPoints', ['stationId', 'status'], {
      name: 'idx_boarding_points_station_status'
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove indexes
    await queryInterface.removeIndex('BoardingPoints', 'idx_boarding_points_station_status');
    await queryInterface.removeIndex('BoardingPoints', 'idx_boarding_points_type');
    await queryInterface.removeIndex('BoardingPoints', 'idx_boarding_points_status');
    await queryInterface.removeIndex('BoardingPoints', 'idx_boarding_points_operator');
    await queryInterface.removeIndex('BoardingPoints', 'idx_boarding_points_station');
    await queryInterface.removeIndex('BoardingPoints', 'idx_boarding_points_code');
    
    // Drop table
    await queryInterface.dropTable('BoardingPoints');
  }
};