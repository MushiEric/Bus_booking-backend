module.exports = (sequelize, DataTypes) => {
  const Seat = sequelize.define('Seat', {
    seatNumber: {
      type: DataTypes.STRING,
      allowNull: false
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: 'available',
      allowNull: false
    },
    reservedBy: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'User ID or session ID who reserved this seat'
    },
    reservedUntil: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When this reservation expires'
    }
  });

  Seat.associate = (models) => {
    Seat.belongsTo(models.Bus, {
      foreignKey: 'busId',
      as: 'bus',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });

    Seat.belongsTo(models.Trip, {
      foreignKey: 'tripId',
      as: 'trip',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });

    Seat.belongsTo(models.Passenger, {
      foreignKey: 'passengerId',
      as: 'passenger',
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });

    Seat.belongsTo(models.User, {
      foreignKey: 'reservedBy',
      as: 'reservingUser',
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
  };

  return Seat;
};
