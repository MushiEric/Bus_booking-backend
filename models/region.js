module.exports = (sequelize, DataTypes) => {
  const Region = sequelize.define('Region', {
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    code: {
      type: DataTypes.STRING(10),
      allowNull: false,
      unique: true
    },
    description: DataTypes.TEXT,
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  });

  Region.associate = (models) => {
    // One-to-many with stations
    Region.hasMany(models.Station, {
      foreignKey: 'regionId',
      as: 'stations'
    });
    
    // Routes from this region
    Region.hasMany(models.Route, {
      foreignKey: 'fromRegionId',
      as: 'departureRoutes'
    });
    
    // Routes to this region
    Region.hasMany(models.Route, {
      foreignKey: 'toRegionId',
      as: 'arrivalRoutes'
    });
  };

  return Region;
};