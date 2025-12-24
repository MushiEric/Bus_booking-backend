'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class BusAmenityMapping extends Model {
    static associate(models) {
      // Junction table associations
      BusAmenityMapping.belongsTo(models.Bus, {
        foreignKey: 'busId',
        as: 'bus'
      });
      
      BusAmenityMapping.belongsTo(models.BusAmenity, {
        foreignKey: 'amenityId',
        as: 'amenity'
      });
    }
  }
  
  BusAmenityMapping.init({
    id: {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: DataTypes.INTEGER
    },
    busId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'buses',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    amenityId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'bus_amenities',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    isAvailable: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
      comment: 'Whether this amenity is currently available on this bus'
    },
    additionalInfo: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Additional information about this amenity for this specific bus'
    }
  }, {
    sequelize,
    modelName: 'BusAmenityMapping',
    tableName: 'bus_amenity_mappings',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['bus_id', 'amenity_id']
      }
    ]
  });
  
  return BusAmenityMapping;
};