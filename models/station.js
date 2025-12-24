module.exports = (sequelize, DataTypes) => {
  const Station = sequelize.define('Station', {
    // Basic identification
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    station_code: {
      type: DataTypes.STRING(10),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true
      }
    },
    
    // Station categorization
    station_type: {
      type: DataTypes.ENUM('terminal', 'intermediate', 'pickup_point', 'drop_point'),
      allowNull: false,
      defaultValue: 'intermediate'
    },
    type: DataTypes.STRING, // Legacy field - keeping for backward compatibility
    
    // Status and verification
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'maintenance', 'suspended'),
      allowNull: false,
      defaultValue: 'active'
    },
    verified_at: DataTypes.DATE,
    verified_by: {
      type: DataTypes.INTEGER,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    
    // Location information
    address: DataTypes.TEXT,
    latitude: {
      type: DataTypes.DECIMAL(10, 8),
      validate: {
        min: -90,
        max: 90
      }
    },
    longitude: {
      type: DataTypes.DECIMAL(11, 8),
      validate: {
        min: -180,
        max: 180
      }
    },
    
    // Contact information
    contact_phone: {
      type: DataTypes.STRING(20),
      validate: {
        is: /^[\+]?[0-9\-\(\)\s]+$/
      }
    },
    contact_email: {
      type: DataTypes.STRING,
      validate: {
        isEmail: true
      }
    },
    
    // Operational information
    operating_hours: {
      type: DataTypes.JSON,
      defaultValue: {
        monday: { open: "06:00", close: "22:00" },
        tuesday: { open: "06:00", close: "22:00" },
        wednesday: { open: "06:00", close: "22:00" },
        thursday: { open: "06:00", close: "22:00" },
        friday: { open: "06:00", close: "22:00" },
        saturday: { open: "06:00", close: "22:00" },
        sunday: { open: "06:00", close: "22:00" }
      }
    },
    
    // Station facilities
    facilities: {
      type: DataTypes.JSON,
      defaultValue: {
        waiting_area: false,
        restrooms: false,
        parking: false,
        food_services: false,
        wifi: false,
        atm: false,
        ticket_office: false
      }
    },
    
    // Capacity and infrastructure
    capacity: {
      type: DataTypes.INTEGER,
      validate: {
        min: 0
      }
    },
    platform_count: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      validate: {
        min: 1
      }
    },
    
    // Legacy field - keeping for backward compatibility
    isTerminal: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    
    // Management information
    manager_name: DataTypes.STRING,
    manager_phone: {
      type: DataTypes.STRING(20),
      validate: {
        is: /^[\+]?[0-9\-\(\)\s]+$/
      }
    },
    description: DataTypes.TEXT,
    
    // Relationships
    regionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Regions',
        key: 'id'
      }
    },
    operatorId: {
      type: DataTypes.INTEGER,
      allowNull: true, // Some stations might be shared
      references: {
        model: 'Operators',
        key: 'id'
      }
    }
  }, {
    indexes: [
      {
        unique: true,
        fields: ['station_code']
      },
      {
        fields: ['status']
      },
      {
        fields: ['station_type']
      },
      {
        fields: ['regionId', 'status']
      },
      {
        fields: ['operatorId']
      }
    ]
  });

  Station.associate = (models) => {
    // Belongs to a region
    Station.belongsTo(models.Region, {
      foreignKey: 'regionId',
      as: 'region'
    });
    
    // Belongs to an operator (optional - some stations might be shared)
    Station.belongsTo(models.Operator, {
      foreignKey: 'operatorId',
      as: 'operator'
    });
    
    // Verified by user
    Station.belongsTo(models.User, {
      foreignKey: 'verified_by',
      as: 'verifier'
    });
    
    // Many-to-many relationship with routes through RouteStation
    Station.belongsToMany(models.Route, { 
      through: models.RouteStation,
      foreignKey: 'stationId',
      as: 'routes'
    });
    
    // Direct access to route-station junction records
    Station.hasMany(models.RouteStation, {
      foreignKey: 'stationId',
      as: 'routeStations'
    });
    
    // Station can have multiple boarding points
    Station.hasMany(models.BoardingPoint, {
      foreignKey: 'stationId',
      as: 'boardingPoints'
    });
  };

  // Instance methods
  Station.prototype.isOperational = function() {
    return this.status === 'active';
  };

  Station.prototype.getOperatingHours = function(day) {
    const dayLower = day.toLowerCase();
    return this.operating_hours && this.operating_hours[dayLower] ? 
           this.operating_hours[dayLower] : null;
  };

  Station.prototype.hasFacility = function(facility) {
    return this.facilities && this.facilities[facility] === true;
  };

  Station.prototype.generateCode = function() {
    // Generate station code based on name and ID
    const namePrefix = this.name.substring(0, 2).toUpperCase();
    return `${namePrefix}${String(this.id).padStart(4, '0')}`;
  };

  return Station;
};
