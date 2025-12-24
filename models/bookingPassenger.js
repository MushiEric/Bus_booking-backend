module.exports = (sequelize, DataTypes) => {
  const BookingPassenger = sequelize.define('BookingPassenger', {
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        isEmail: true
      }
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: false
    },
    gender: {
      type: DataTypes.ENUM('male', 'female', 'other'),
      allowNull: false
    },
    age: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1,
        max: 120
      }
    },
    idType: {
      type: DataTypes.ENUM('national_id', 'passport', 'driving_license', 'student_id'),
      allowNull: true
    },
    idNumber: {
      type: DataTypes.STRING,
      allowNull: true
    },
    seatNumber: {
      type: DataTypes.STRING,
      allowNull: false
    },
    fare: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    onboardingStation: {
      type: DataTypes.STRING,
      allowNull: false
    },
    droppingStation: {
      type: DataTypes.STRING,
      allowNull: false
    }
  });

  BookingPassenger.associate = (models) => {
    BookingPassenger.belongsTo(models.Booking, {
      foreignKey: 'bookingId',
      as: 'booking'
    });

    BookingPassenger.belongsTo(models.Seat, {
      foreignKey: 'seatId',
      as: 'seat'
    });
  };

  return BookingPassenger;
};