'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class BusAmenity extends Model {
    static associate(models) {
      // Many-to-many relationship with Bus through BusAmenityMapping
      BusAmenity.belongsToMany(models.Bus, {
        through: 'BusAmenityMapping',
        as: 'buses',
        foreignKey: 'amenityId',
        otherKey: 'busId'
      });
    }
  }
  
  BusAmenity.init({
    id: {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: DataTypes.INTEGER
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    icon: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Icon name or URL for the amenity'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'BusAmenity',
    tableName: 'bus_amenities',
    timestamps: true,
    underscored: true
  });
  
  return BusAmenity;
};