module.exports = (sequelize, DataTypes) => {
  const Booking = sequelize.define('Booking', {
    bookingReference: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false
    },
    totalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'cancelled', 'completed', 'expired'),
      defaultValue: 'pending',
      allowNull: false
    },
    paymentStatus: {
      type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
      defaultValue: 'pending',
      allowNull: false
    },
    paymentMethod: {
      type: DataTypes.ENUM('cash', 'card', 'mobile_money', 'bank_transfer'),
      allowNull: true
    },
    contactEmail: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isEmail: true
      }
    },
    contactPhone: {
      type: DataTypes.STRING,
      allowNull: false
    },
    specialRequests: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'Booking expires if not confirmed by this time'
    },
    confirmedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    cancellationReason: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  });

  Booking.associate = (models) => {
    Booking.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      allowNull: true // Can be guest booking
    });

    Booking.belongsTo(models.Trip, {
      foreignKey: 'tripId',
      as: 'trip',
      allowNull: false
    });

    Booking.hasMany(models.Ticket, {
      foreignKey: 'bookingId',
      as: 'tickets'
    });

    Booking.hasMany(models.BookingPassenger, {
      foreignKey: 'bookingId',
      as: 'passengers'
    });

    Booking.hasMany(models.Payment, {
      foreignKey: 'bookingId',
      as: 'payments'
    });
  };

  return Booking;
};