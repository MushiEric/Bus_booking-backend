module.exports = (sequelize, DataTypes) => {
  const Bus = sequelize.define('Bus', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    operatorId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Operators',
        key: 'id'
      }
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [2, 100]
      }
    },
    licensePlate: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
        len: [6, 20]
      }
    },
    capacity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 10,
        max: 80
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    busModel: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Bus/Coach model e.g., Marcopolo G7, Zhongtong, Yutong D12, Yutong F12+'
    },
    busType: {
      type: DataTypes.ENUM('standard', 'luxury', 'vip', 'semi_luxury'),
      defaultValue: 'standard'
    },
    manufacturer: {
      type: DataTypes.STRING,
      allowNull: true
    },
    year: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1990,
        max: new Date().getFullYear() + 1
      }
    },
    status: {
      type: DataTypes.ENUM('active', 'maintenance', 'inactive', 'retired'),
      defaultValue: 'active'
    },
    features: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Array of bus features like AC, WiFi, USB charging, etc.'
    }
  });

  // Associations
  Bus.associate = (models) => {
    // Belongs to Operator
    Bus.belongsTo(models.Operator, {
      foreignKey: 'operatorId',
      as: 'operator',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    });

    Bus.hasMany(models.Trip, {
      foreignKey: 'busId',
      as: 'trips',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });

    Bus.hasMany(models.Ticket, {
      foreignKey: 'busId',
      as: 'tickets',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });

    Bus.hasMany(models.Seat, {
      foreignKey: 'busId',
      as: 'seats',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });

    // Many-to-many relationship with BusAmenity through BusAmenityMapping
    Bus.belongsToMany(models.BusAmenity, {
      through: 'BusAmenityMapping',
      as: 'amenities',
      foreignKey: 'busId',
      otherKey: 'amenityId'
    });

    // Direct access to junction table for additional data
    Bus.hasMany(models.BusAmenityMapping, {
      foreignKey: 'busId',
      as: 'amenityMappings'
    });
  };

  return Bus;
};
