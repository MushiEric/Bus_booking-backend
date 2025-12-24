module.exports = (sequelize, DataTypes) => {
  const RouteStation = sequelize.define('RouteStation', {
    routeId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    stationId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    sequenceOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: 'Order of station in the route (1st, 2nd, 3rd stop, etc.)'
    },
    distanceFromStart: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Distance in km from the starting station'
    },
    travelTimeFromStart: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Travel time in minutes from the starting station'
    },
    fare: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: 'Fare from the starting station to this station'
    },
    isPickupPoint: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Whether passengers can board at this station'
    },
    isDropoffPoint: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Whether passengers can alight at this station'
    }
  });

  RouteStation.associate = (models) => {
    RouteStation.belongsTo(models.Route, { 
      foreignKey: 'routeId',
      as: 'route'
    });
    RouteStation.belongsTo(models.Station, { 
      foreignKey: 'stationId',
      as: 'station'
    });
  };

  return RouteStation;
};