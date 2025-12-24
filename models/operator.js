const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Operator = sequelize.define('Operator', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      unique: true,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    company_name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [2, 100]
      }
    },
    tinNumber: {
      type: DataTypes.STRING(9),
      allowNull: true,
      unique: true,
      validate: {
        len: [9, 9],
        isNumeric: true
      }
    },
    license_number: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true
      }
    },
    operator_email: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        isEmail: true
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
      allowNull: true, // Allow null until registration is completed
      validate: {
        len: [6, 255]
      }
    },
    contact_phone: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        is: /^[\+]?[0-9]{9,15}$/
      }
    },
    office_address: {
      type: DataTypes.TEXT
    },
    operatingRegions: {
      type: DataTypes.JSON,
      defaultValue: [],
      validate: {
        isArray(value) {
          if (!Array.isArray(value)) {
            throw new Error('Operating regions must be an array');
          }
        }
      }
    },
    status: {
      type: DataTypes.ENUM('pending', 'active', 'suspended', 'inactive', 'under_review'),
      defaultValue: 'pending'
    },
    verifiedAt: {
      type: DataTypes.DATE
    },
    lastLoginAt: {
      type: DataTypes.DATE
    },
    invitationToken: {
      type: DataTypes.STRING,
      allowNull: true
    },
    invitationExpires: {
      type: DataTypes.DATE,
      allowNull: true
    }
  }, {
    tableName: 'Operators',
    timestamps: true,
    hooks: {
      beforeCreate: async (operator) => {
        if (operator.password) {
          const bcrypt = require('bcrypt');
          operator.password = await bcrypt.hash(operator.password, 10);
        }
      },
      beforeUpdate: async (operator) => {
        if (operator.changed('password') && operator.password) {
          const bcrypt = require('bcrypt');
          operator.password = await bcrypt.hash(operator.password, 10);
        }
      }
    }
  });

  // Instance methods
  Operator.prototype.comparePassword = async function(password) {
    if (!this.password) {
      return false; // No password set yet
    }
    const bcrypt = require('bcrypt');
    return await bcrypt.compare(password, this.password);
  };

  Operator.prototype.updateLastLogin = async function() {
    this.lastLoginAt = new Date();
    return await this.save({ fields: ['lastLoginAt'] });
  };

  // Associations
  Operator.associate = (models) => {
    // Operator belongs to user
    Operator.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });

    // Operator has many buses
    Operator.hasMany(models.Bus, {
      foreignKey: 'operatorId',
      as: 'buses'
    });

    // Operator has many routes
    Operator.hasMany(models.Route, {
      foreignKey: 'operatorId',
      as: 'routes'
    });

    // Operator has many stations
    Operator.hasMany(models.Station, {
      foreignKey: 'operatorId',
      as: 'stations'
    });

    // Operator has many trips
    Operator.hasMany(models.Trip, {
      foreignKey: 'operatorId',
      as: 'trips'
    });

    // Note: CancellationPolicy model will be added when that table is implemented
  };

  return Operator;
};