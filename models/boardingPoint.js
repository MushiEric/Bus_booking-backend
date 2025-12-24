module.exports = (sequelize, DataTypes) => {
  const BoardingPoint = sequelize.define('BoardingPoint', {
    // Basic identification
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    code: {
      type: DataTypes.STRING(15),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true
      }
    },
    
    // Point classification
    point_type: {
      type: DataTypes.ENUM('boarding', 'dropping', 'both'),
      allowNull: false,
      defaultValue: 'both'
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'maintenance', 'temporary'),
      allowNull: false,
      defaultValue: 'active'
    },
    
    // Location information
    address: DataTypes.TEXT,
    landmark: DataTypes.STRING,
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
    
    // Operational details
    platform_number: DataTypes.STRING(10),
    capacity: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      validate: {
        min: 1
      }
    },
    estimated_boarding_time: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      validate: {
        min: 1,
        max: 60
      }
    },
    
    // Facilities and accessibility
    accessibility_features: {
      type: DataTypes.JSON,
      defaultValue: {
        wheelchair_accessible: false,
        covered_waiting_area: false,
        seating_available: false,
        lighting: false,
        security_camera: false
      }
    },
    
    // Contact and management
    contact_person: DataTypes.STRING,
    contact_phone: {
      type: DataTypes.STRING(20),
      validate: {
        is: /^[\+]?[0-9\-\(\)\s]+$/
      }
    },
    instructions: DataTypes.TEXT,
    
    // Verification
    verified_at: DataTypes.DATE,
    verified_by: {
      type: DataTypes.INTEGER,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    
    // Relationships
    stationId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Stations',
        key: 'id'
      }
    },
    operatorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Operators',
        key: 'id'
      }
    }
  }, {
    indexes: [
      {
        unique: true,
        fields: ['code']
      },
      {
        fields: ['stationId']
      },
      {
        fields: ['operatorId']
      },
      {
        fields: ['status']
      },
      {
        fields: ['point_type']
      },
      {
        fields: ['stationId', 'status']
      }
    ]
  });

  BoardingPoint.associate = (models) => {
    // Belongs to a station
    BoardingPoint.belongsTo(models.Station, {
      foreignKey: 'stationId',
      as: 'station'
    });
    
    // Belongs to an operator (optional)
    BoardingPoint.belongsTo(models.Operator, {
      foreignKey: 'operatorId',
      as: 'operator'
    });
    
    // Verified by user
    BoardingPoint.belongsTo(models.User, {
      foreignKey: 'verified_by',
      as: 'verifier'
    });
    
    // Used in route stops
    BoardingPoint.hasMany(models.RouteStop, {
      foreignKey: 'boardingPointId',
      as: 'routeStops'
    });
    
    // Note: Ticket associations will be added when Ticket model is enhanced with boarding/dropping point fields
  };

  // Instance methods
  BoardingPoint.prototype.isOperational = function() {
    return this.status === 'active';
  };

  BoardingPoint.prototype.canBoard = function() {
    return this.point_type === 'boarding' || this.point_type === 'both';
  };

  BoardingPoint.prototype.canDrop = function() {
    return this.point_type === 'dropping' || this.point_type === 'both';
  };

  BoardingPoint.prototype.hasFeature = function(feature) {
    return this.accessibility_features && this.accessibility_features[feature] === true;
  };

  BoardingPoint.prototype.getFullName = function() {
    return this.landmark ? `${this.name} (${this.landmark})` : this.name;
  };

  BoardingPoint.prototype.generateCode = function() {
    // Generate boarding point code based on station and sequence
    const stationPrefix = this.Station ? this.Station.station_code.substring(0, 3) : 'BP';
    return `${stationPrefix}${String(this.id).padStart(3, '0')}`;
  };

  // Class methods
  BoardingPoint.findActiveByStation = function(stationId) {
    return this.findAll({
      where: {
        stationId: stationId,
        status: 'active'
      },
      order: [['platform_number', 'ASC'], ['name', 'ASC']]
    });
  };

  BoardingPoint.findByPointType = function(pointType, stationId = null) {
    const where = {
      point_type: [pointType, 'both'],
      status: 'active'
    };
    
    if (stationId) {
      where.stationId = stationId;
    }
    
    return this.findAll({
      where,
      include: [{
        model: sequelize.models.Station,
        as: 'station'
      }],
      order: [['name', 'ASC']]
    });
  };

  return BoardingPoint;
};