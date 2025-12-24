const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Role = sequelize.define('Role', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.ENUM('admin', 'operator', 'customer'),
      allowNull: false,
      unique: true,
      validate: {
        isIn: [['admin', 'operator', 'customer']]
      }
    },
    status: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    tableName: 'Roles',
    timestamps: true
  });

  // Associations
  Role.associate = (models) => {
    // Role has many users
    Role.hasMany(models.User, {
      foreignKey: 'roleId',
      as: 'users'
    });
  };

  return Role;
};