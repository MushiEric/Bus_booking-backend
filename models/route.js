module.exports = (sequelize, DataTypes) => {
  const Route = sequelize.define('Route', {
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Route name e.g., "Dar es Salaam - Arusha Express"'
    },
    fromRegionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Regions',
        key: 'id'
      }
    },
    toRegionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Regions',
        key: 'id'
      }
    },
    distance: DataTypes.INTEGER,
    travelTime: DataTypes.STRING,
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  });

  Route.associate = (models) => {
    Route.hasMany(models.Trip, { foreignKey: 'routeId', as: 'trips' });
    
    // Route belongs to from and to regions
    Route.belongsTo(models.Region, {
      foreignKey: 'fromRegionId',
      as: 'fromRegion'
    });
    
    Route.belongsTo(models.Region, {
      foreignKey: 'toRegionId',
      as: 'toRegion'
    });
    
    // Many-to-many relationship with stations through RouteStation
    Route.belongsToMany(models.Station, { 
      through: models.RouteStation,
      foreignKey: 'routeId',
      as: 'stations'
    });
    
    // Direct access to route-station junction records
    Route.hasMany(models.RouteStation, {
      foreignKey: 'routeId',
      as: 'routeStations'
    });
  };

  return Route;
};
