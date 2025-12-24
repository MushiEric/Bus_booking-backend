module.exports = (sequelize, DataTypes) => {
  const Trip = sequelize.define('Trip', {
    departureDate: DataTypes.DATE,
    departureTime: DataTypes.TIME,
    arrivalTime: DataTypes.TIME,
    price: DataTypes.DECIMAL,
    availableSeats: DataTypes.INTEGER,
    busId: DataTypes.INTEGER,
    routeId: DataTypes.INTEGER,
  });

  Trip.associate = (models) => {
    Trip.belongsTo(models.Bus, { foreignKey: 'busId' ,as: 'bus' });
    Trip.belongsTo(models.Route ,{ foreignKey: 'routeId', as: 'route' });
    Trip.hasMany(models.Seat, { foreignKey: 'tripId', as: 'seats' });
    Trip.hasMany(models.Station, { foreignKey: 'tripId', as: 'stations' });
    Trip.hasMany(models.Ticket, { foreignKey: 'tripId' });
  };

  return Trip;
};
