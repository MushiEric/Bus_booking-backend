module.exports = (sequelize, DataTypes) => {
  const Passenger = sequelize.define('Passenger', {
    name: DataTypes.STRING,
    email: DataTypes.STRING,
    phone: DataTypes.STRING,
    gender: DataTypes.STRING,
    onboardingStation: DataTypes.STRING,
    droppingStation: DataTypes.STRING,
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true, // A passenger can be booked by a user or as a guest
      references: {
        model: 'Users',
        key: 'id'
      }
    }
  });

  Passenger.associate = (models) => {
    Passenger.hasMany(models.Ticket, { foreignKey: 'passengerId' });
    Passenger.belongsTo(models.User, { 
      foreignKey: 'userId',
      as: 'bookedBy'
    });
  };

  return Passenger;
};
