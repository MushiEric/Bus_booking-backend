module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    firstName: {
      type: DataTypes.STRING,
      allowNull: true, // Made optional for backward compatibility
      validate: {
        len: [2, 50]
      }
    },
    lastName: {
      type: DataTypes.STRING,
      allowNull: true, // Made optional for backward compatibility
      validate: {
        len: [2, 50]
      }
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [6, 255]
      }
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      validate: {
        is: /^[\+]?[1-9][\d]{0,15}$/
      }
    },
    roleId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Roles',
        key: 'id'
      }
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    emailVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    notificationPreferences: {
      type: DataTypes.JSON,
      defaultValue: {
        sms_enabled: true,
        email_enabled: false,
        push_enabled: true,
        reminder_before_departure: true,
        trip_changes: true,
        promotions: false
      }
    },
    preferredLanguage: {
      type: DataTypes.ENUM('en', 'sw'),
      defaultValue: 'en'
    },
    lastLogin: {
      type: DataTypes.DATE,
      allowNull: true
    }
  }, {
    tableName: 'Users',
    timestamps: true,
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          const bcrypt = require('bcrypt');
          user.password = await bcrypt.hash(user.password, 10);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('password')) {
          const bcrypt = require('bcrypt');
          user.password = await bcrypt.hash(user.password, 10);
        }
      }
    }
  });

  User.associate = (models) => {
    // User belongs to role
    User.belongsTo(models.Role, {
      foreignKey: 'roleId',
      as: 'userRole'
    });

    // User has one operator profile (if role is operator)
    User.hasOne(models.Operator, {
      foreignKey: 'userId',
      as: 'operatorProfile'
    });

    // User has many bookings
    User.hasMany(models.Booking, {
      foreignKey: 'userId',
      as: 'bookings'
    });

    // Note: Notification and Cancellation models will be added when those tables are implemented
  };

  // Instance methods
  User.prototype.comparePassword = async function(password) {
    const bcrypt = require('bcrypt');
    return await bcrypt.compare(password, this.password);
  };

  User.prototype.updateLastLogin = async function() {
    this.lastLogin = new Date();
    return await this.save({ fields: ['lastLogin'] });
  };

  return User;
};