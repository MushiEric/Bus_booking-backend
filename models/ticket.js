module.exports = (sequelize, DataTypes) => {
  const Ticket = sequelize.define('Ticket', {
    fare: DataTypes.DECIMAL,
    paymentStatus: DataTypes.STRING,
    passengerId: DataTypes.INTEGER,
    busId: DataTypes.INTEGER,
    routeId: DataTypes.INTEGER,
    tripId: DataTypes.INTEGER,
    seatNumber: DataTypes.STRING,
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true, // Can be booked by registered user or guest
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    bookingReference: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false
    },
    bookingStatus: {
      type: DataTypes.ENUM('confirmed', 'cancelled', 'completed'),
      defaultValue: 'confirmed',
      allowNull: false
    }
  });

  Ticket.associate = (models) => {
    Ticket.belongsTo(models.Passenger, { foreignKey: 'passengerId' });
    Ticket.belongsTo(models.Bus, { foreignKey: 'busId' });
    Ticket.belongsTo(models.Route, { foreignKey: 'routeId' });
    Ticket.belongsTo(models.Trip, { foreignKey: 'tripId' });
    Ticket.belongsTo(models.User, { 
      foreignKey: 'userId',
      as: 'bookedBy'
    });
  };

  return Ticket;
};
