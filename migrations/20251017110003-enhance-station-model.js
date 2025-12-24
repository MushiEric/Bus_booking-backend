'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Remove the incorrect tripId field
    try {
      await queryInterface.removeColumn('Stations', 'tripId');
    } catch (error) {
      console.log('tripId column might not exist:', error.message);
    }

    // Add station_code field (initially nullable)
    await queryInterface.addColumn('Stations', 'station_code', {
      type: Sequelize.STRING(10),
      allowNull: true, // Initially allow null for existing records
      comment: 'Unique station identifier code'
    });

    // Generate codes for existing stations
    const [stations] = await queryInterface.sequelize.query(
      'SELECT id, name FROM Stations WHERE station_code IS NULL'
    );
    
    for (let i = 0; i < stations.length; i++) {
      const station = stations[i];
      const code = `ST${String(station.id).padStart(4, '0')}`;
      await queryInterface.sequelize.query(
        'UPDATE Stations SET station_code = :code WHERE id = :id',
        {
          replacements: { code, id: station.id },
          type: queryInterface.sequelize.QueryTypes.UPDATE
        }
      );
    }

    // Now make station_code NOT NULL and add unique constraint
    await queryInterface.changeColumn('Stations', 'station_code', {
      type: Sequelize.STRING(10),
      allowNull: false,
      comment: 'Unique station identifier code'
    });

    await queryInterface.addColumn('Stations', 'station_type', {
      type: Sequelize.ENUM('terminal', 'intermediate', 'pickup_point', 'drop_point'),
      allowNull: false,
      defaultValue: 'intermediate',
      comment: 'Type of station for routing purposes'
    });

    await queryInterface.addColumn('Stations', 'status', {
      type: Sequelize.ENUM('active', 'inactive', 'maintenance', 'suspended'),
      allowNull: false,
      defaultValue: 'active',
      comment: 'Current operational status'
    });

    // Location and contact information
    await queryInterface.addColumn('Stations', 'latitude', {
      type: Sequelize.DECIMAL(10, 8),
      allowNull: true,
      comment: 'GPS latitude for location mapping'
    });

    await queryInterface.addColumn('Stations', 'longitude', {
      type: Sequelize.DECIMAL(11, 8),
      allowNull: true,
      comment: 'GPS longitude for location mapping'
    });

    await queryInterface.addColumn('Stations', 'contact_phone', {
      type: Sequelize.STRING(20),
      allowNull: true,
      comment: 'Station contact phone number'
    });

    await queryInterface.addColumn('Stations', 'contact_email', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'Station contact email address'
    });

    // Operational information
    await queryInterface.addColumn('Stations', 'operating_hours', {
      type: Sequelize.JSON,
      allowNull: true,
      defaultValue: {
        monday: { open: "06:00", close: "22:00" },
        tuesday: { open: "06:00", close: "22:00" },
        wednesday: { open: "06:00", close: "22:00" },
        thursday: { open: "06:00", close: "22:00" },
        friday: { open: "06:00", close: "22:00" },
        saturday: { open: "06:00", close: "22:00" },
        sunday: { open: "06:00", close: "22:00" }
      },
      comment: 'Daily operating hours for the station'
    });

    await queryInterface.addColumn('Stations', 'facilities', {
      type: Sequelize.JSON,
      allowNull: true,
      defaultValue: {
        waiting_area: false,
        restrooms: false,
        parking: false,
        food_services: false,
        wifi: false,
        atm: false,
        ticket_office: false
      },
      comment: 'Available facilities at the station'
    });

    await queryInterface.addColumn('Stations', 'capacity', {
      type: Sequelize.INTEGER,
      allowNull: true,
      comment: 'Maximum number of buses that can be accommodated simultaneously'
    });

    await queryInterface.addColumn('Stations', 'platform_count', {
      type: Sequelize.INTEGER,
      allowNull: true,
      defaultValue: 1,
      comment: 'Number of boarding platforms available'
    });

    // Administrative fields
    await queryInterface.addColumn('Stations', 'manager_name', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'Name of the station manager'
    });

    await queryInterface.addColumn('Stations', 'manager_phone', {
      type: Sequelize.STRING(20),
      allowNull: true,
      comment: 'Phone number of the station manager'
    });

    await queryInterface.addColumn('Stations', 'description', {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Additional information about the station'
    });

    await queryInterface.addColumn('Stations', 'verified_at', {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'When the station was last verified'
    });

    await queryInterface.addColumn('Stations', 'verified_by', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'Users',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
      comment: 'User who verified the station'
    });

    // Add indexes for better performance
    await queryInterface.addIndex('Stations', ['station_code'], {
      unique: true,
      name: 'idx_stations_code'
    });

    await queryInterface.addIndex('Stations', ['status'], {
      name: 'idx_stations_status'
    });

    await queryInterface.addIndex('Stations', ['station_type'], {
      name: 'idx_stations_type'
    });

    await queryInterface.addIndex('Stations', ['regionId', 'status'], {
      name: 'idx_stations_region_status'
    });

    await queryInterface.addIndex('Stations', ['operatorId'], {
      name: 'idx_stations_operator'
    });

    // Add foreign key constraint for operatorId if it doesn't exist
    try {
      await queryInterface.addConstraint('Stations', {
        fields: ['operatorId'],
        type: 'foreign key',
        name: 'fk_stations_operator_id',
        references: {
          table: 'Operators',
          field: 'id'
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE'
      });
    } catch (error) {
      console.log('Foreign key constraint for operatorId already exists or error:', error.message);
    }
  },

  async down(queryInterface, Sequelize) {
    // Remove indexes
    await queryInterface.removeIndex('Stations', 'idx_stations_operator');
    await queryInterface.removeIndex('Stations', 'idx_stations_region_status');
    await queryInterface.removeIndex('Stations', 'idx_stations_type');
    await queryInterface.removeIndex('Stations', 'idx_stations_status');
    await queryInterface.removeIndex('Stations', 'idx_stations_code');

    // Remove foreign key constraint
    try {
      await queryInterface.removeConstraint('Stations', 'fk_stations_operator_id');
    } catch (error) {
      console.log('Foreign key constraint removal failed:', error.message);
    }

    // Remove added columns
    await queryInterface.removeColumn('Stations', 'verified_by');
    await queryInterface.removeColumn('Stations', 'verified_at');
    await queryInterface.removeColumn('Stations', 'description');
    await queryInterface.removeColumn('Stations', 'manager_phone');
    await queryInterface.removeColumn('Stations', 'manager_name');
    await queryInterface.removeColumn('Stations', 'platform_count');
    await queryInterface.removeColumn('Stations', 'capacity');
    await queryInterface.removeColumn('Stations', 'facilities');
    await queryInterface.removeColumn('Stations', 'operating_hours');
    await queryInterface.removeColumn('Stations', 'contact_email');
    await queryInterface.removeColumn('Stations', 'contact_phone');
    await queryInterface.removeColumn('Stations', 'longitude');
    await queryInterface.removeColumn('Stations', 'latitude');
    await queryInterface.removeColumn('Stations', 'status');
    await queryInterface.removeColumn('Stations', 'station_type');
    await queryInterface.removeColumn('Stations', 'station_code');

    // Re-add tripId if needed
    await queryInterface.addColumn('Stations', 'tripId', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'Trips',
        key: 'id'
      }
    });
  }
};