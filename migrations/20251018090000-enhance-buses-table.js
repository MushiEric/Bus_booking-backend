'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Add new columns to Buses table
      await queryInterface.addColumn('Buses', 'busType', {
        type: Sequelize.ENUM('standard', 'luxury', 'vip', 'semi_luxury'),
        defaultValue: 'standard',
        allowNull: false
      }, { transaction });

      await queryInterface.addColumn('Buses', 'manufacturer', {
        type: Sequelize.STRING,
        allowNull: true
      }, { transaction });

      await queryInterface.addColumn('Buses', 'year', {
        type: Sequelize.INTEGER,
        allowNull: true,
        validate: {
          min: 1990,
          max: new Date().getFullYear() + 1
        }
      }, { transaction });

      await queryInterface.addColumn('Buses', 'status', {
        type: Sequelize.ENUM('active', 'maintenance', 'inactive', 'retired'),
        defaultValue: 'active',
        allowNull: false
      }, { transaction });

      await queryInterface.addColumn('Buses', 'features', {
        type: Sequelize.JSON,
        defaultValue: '[]',
        allowNull: true
      }, { transaction });

      // Add constraints and validations
      await queryInterface.changeColumn('Buses', 'name', {
        type: Sequelize.STRING,
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [2, 100]
        }
      }, { transaction });

      await queryInterface.changeColumn('Buses', 'licensePlate', {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
        validate: {
          notEmpty: true,
          len: [6, 20]
        }
      }, { transaction });

      await queryInterface.changeColumn('Buses', 'capacity', {
        type: Sequelize.INTEGER,
        allowNull: false,
        validate: {
          min: 10,
          max: 80
        }
      }, { transaction });

      await queryInterface.changeColumn('Buses', 'description', {
        type: Sequelize.TEXT,
        allowNull: true
      }, { transaction });

      await queryInterface.changeColumn('Buses', 'operatorId', {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Operators',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      }, { transaction });

      // Remove the old 'operator' column if it exists (replaced by operatorId)
      const tableDescription = await queryInterface.describeTable('Buses');
      if (tableDescription.operator) {
        await queryInterface.removeColumn('Buses', 'operator', { transaction });
      }

      // Add unique constraint on licensePlate if not exists
      try {
        await queryInterface.addConstraint('Buses', {
          fields: ['licensePlate'],
          type: 'unique',
          name: 'buses_license_plate_unique'
        }, { transaction });
      } catch (error) {
        // Constraint might already exist, ignore error
        console.log('License plate unique constraint might already exist');
      }

      await transaction.commit();
      console.log('✅ Buses table enhanced successfully');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Error enhancing Buses table:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Remove added columns
      await queryInterface.removeColumn('Buses', 'busType', { transaction });
      await queryInterface.removeColumn('Buses', 'manufacturer', { transaction });
      await queryInterface.removeColumn('Buses', 'year', { transaction });
      await queryInterface.removeColumn('Buses', 'status', { transaction });
      await queryInterface.removeColumn('Buses', 'features', { transaction });

      // Revert column changes to original state
      await queryInterface.changeColumn('Buses', 'name', {
        type: Sequelize.STRING,
        allowNull: true
      }, { transaction });

      await queryInterface.changeColumn('Buses', 'licensePlate', {
        type: Sequelize.STRING,
        allowNull: true
      }, { transaction });

      await queryInterface.changeColumn('Buses', 'capacity', {
        type: Sequelize.INTEGER,
        allowNull: true
      }, { transaction });

      await queryInterface.changeColumn('Buses', 'description', {
        type: Sequelize.STRING,
        allowNull: true
      }, { transaction });

      await queryInterface.changeColumn('Buses', 'operatorId', {
        type: Sequelize.INTEGER,
        allowNull: true
      }, { transaction });

      // Add back the operator column
      await queryInterface.addColumn('Buses', 'operator', {
        type: Sequelize.STRING,
        allowNull: true
      }, { transaction });

      // Remove unique constraint
      try {
        await queryInterface.removeConstraint('Buses', 'buses_license_plate_unique', { transaction });
      } catch (error) {
        // Constraint might not exist, ignore error
      }

      await transaction.commit();
      console.log('✅ Buses table migration rolled back successfully');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Error rolling back Buses table migration:', error);
      throw error;
    }
  }
};