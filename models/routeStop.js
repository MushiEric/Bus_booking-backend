module.exports = (sequelize, DataTypes) => {
  const RouteStop = sequelize.define('RouteStop', {
    // Route relationship
    routeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Routes',
        key: 'id'
      }
    },
    
    // Stop location - either station or specific boarding point
    stationId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Stations',
        key: 'id'
      }
    },
    boardingPointId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'BoardingPoints',
        key: 'id'
      }
    },
    
    // Sequence and timing
    stop_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1
      }
    },
    estimated_arrival_offset: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0
      }
    },
    estimated_departure_offset: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 0
      }
    },
    stop_duration: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
      validate: {
        min: 1,
        max: 120
      }
    },
    
    // Stop classification
    stop_type: {
      type: DataTypes.ENUM('origin', 'destination', 'intermediate', 'express'),
      allowNull: false,
      defaultValue: 'intermediate'
    },
    operation_type: {
      type: DataTypes.ENUM('boarding_only', 'dropping_only', 'both'),
      allowNull: false,
      defaultValue: 'both'
    },
    
    // Distance and pricing
    distance_from_origin: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    cumulative_distance: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    base_fare_from_origin: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    
    // Operational flags
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    is_express_stop: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    is_night_stop: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    
    // Capacity and accessibility
    max_boarding_capacity: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1
      }
    },
    wheelchair_accessible: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    
    // Additional information
    conditions: {
      type: DataTypes.JSON,
      allowNull: true
    },
    special_instructions: DataTypes.TEXT,
    
    // Administrative
    last_updated_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Users',
        key: 'id'
      }
    }
  }, {
    indexes: [
      {
        fields: ['routeId']
      },
      {
        fields: ['stationId']
      },
      {
        fields: ['boardingPointId']
      },
      {
        unique: true,
        fields: ['routeId', 'stop_order']
      },
      {
        fields: ['stop_type']
      },
      {
        fields: ['is_active']
      },
      {
        fields: ['routeId', 'is_active']
      }
    ],
    validate: {
      // Ensure either stationId or boardingPointId is provided
      locationRequired() {
        if (!this.stationId && !this.boardingPointId) {
          throw new Error('Either stationId or boardingPointId must be provided');
        }
      },
      // Ensure departure offset is greater than arrival offset
      departureAfterArrival() {
        if (this.estimated_departure_offset && 
            this.estimated_departure_offset < this.estimated_arrival_offset) {
          throw new Error('Departure offset must be greater than or equal to arrival offset');
        }
      }
    }
  });

  RouteStop.associate = (models) => {
    // Belongs to a route
    RouteStop.belongsTo(models.Route, {
      foreignKey: 'routeId',
      as: 'route'
    });
    
    // Belongs to a station (optional)
    RouteStop.belongsTo(models.Station, {
      foreignKey: 'stationId',
      as: 'station'
    });
    
    // Belongs to a boarding point (optional)
    RouteStop.belongsTo(models.BoardingPoint, {
      foreignKey: 'boardingPointId',
      as: 'boardingPoint'
    });
    
    // Last updated by user
    RouteStop.belongsTo(models.User, {
      foreignKey: 'last_updated_by',
      as: 'updatedBy'
    });
  };

  // Instance methods
  RouteStop.prototype.getLocationName = function() {
    if (this.BoardingPoint) {
      return this.BoardingPoint.name;
    } else if (this.Station) {
      return this.Station.name;
    }
    return 'Unknown Location';
  };

  RouteStop.prototype.getLocationCode = function() {
    if (this.BoardingPoint) {
      return this.BoardingPoint.code;
    } else if (this.Station) {
      return this.Station.station_code;
    }
    return null;
  };

  RouteStop.prototype.canBoard = function() {
    return this.operation_type === 'boarding_only' || this.operation_type === 'both';
  };

  RouteStop.prototype.canDrop = function() {
    return this.operation_type === 'dropping_only' || this.operation_type === 'both';
  };

  RouteStop.prototype.isOrigin = function() {
    return this.stop_type === 'origin';
  };

  RouteStop.prototype.isDestination = function() {
    return this.stop_type === 'destination';
  };

  RouteStop.prototype.isIntermediate = function() {
    return this.stop_type === 'intermediate';
  };

  RouteStop.prototype.getEstimatedArrivalTime = function(routeStartTime) {
    const startTime = new Date(routeStartTime);
    return new Date(startTime.getTime() + (this.estimated_arrival_offset * 60000));
  };

  RouteStop.prototype.getEstimatedDepartureTime = function(routeStartTime) {
    const startTime = new Date(routeStartTime);
    const offset = this.estimated_departure_offset || 
                   (this.estimated_arrival_offset + this.stop_duration);
    return new Date(startTime.getTime() + (offset * 60000));
  };

  // Class methods
  RouteStop.findByRoute = function(routeId, includeInactive = false) {
    const where = { routeId };
    if (!includeInactive) {
      where.is_active = true;
    }
    
    return this.findAll({
      where,
      include: [
        {
          model: sequelize.models.Station,
          as: 'station'
        },
        {
          model: sequelize.models.BoardingPoint,
          as: 'boardingPoint'
        }
      ],
      order: [['stop_order', 'ASC']]
    });
  };

  RouteStop.findOriginAndDestination = function(routeId) {
    return this.findAll({
      where: {
        routeId,
        stop_type: ['origin', 'destination'],
        is_active: true
      },
      include: [
        {
          model: sequelize.models.Station,
          as: 'station'
        },
        {
          model: sequelize.models.BoardingPoint,
          as: 'boardingPoint'
        }
      ],
      order: [['stop_order', 'ASC']]
    });
  };

  RouteStop.calculateTotalDistance = function(routeId) {
    return this.max('cumulative_distance', {
      where: {
        routeId,
        is_active: true
      }
    });
  };

  RouteStop.reorderStops = async function(routeId, stopOrders) {
    // stopOrders should be array of {id, stop_order}
    const transaction = await sequelize.transaction();
    
    try {
      for (const stopOrder of stopOrders) {
        await this.update(
          { stop_order: stopOrder.stop_order },
          { 
            where: { id: stopOrder.id, routeId },
            transaction 
          }
        );
      }
      
      await transaction.commit();
      return true;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  };

  return RouteStop;
};