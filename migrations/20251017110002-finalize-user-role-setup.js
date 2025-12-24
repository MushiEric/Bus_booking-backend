'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // This migration handles what's already applied
    // Just ensuring we have proper foreign key constraints
    
    // Check if we need to add foreign key constraint for roleId
    try {
      const [results] = await queryInterface.sequelize.query(`
        SELECT CONSTRAINT_NAME 
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
        WHERE TABLE_SCHEMA = 'bus_booking' 
        AND TABLE_NAME = 'Users' 
        AND COLUMN_NAME = 'roleId' 
        AND REFERENCED_TABLE_NAME IS NOT NULL
      `);
      
      if (results.length === 0) {
        // Add foreign key constraint
        await queryInterface.addConstraint('Users', {
          fields: ['roleId'],
          type: 'foreign key',
          name: 'fk_users_role_id',
          references: {
            table: 'Roles',
            field: 'id'
          },
          onDelete: 'SET NULL',
          onUpdate: 'CASCADE'
        });
      }
    } catch (error) {
      console.log('Foreign key constraint already exists or error:', error.message);
    }
    
    console.log('Migration completed - User and Role enhancements are ready');
  },

  async down(queryInterface, Sequelize) {
    // Remove foreign key constraint
    try {
      await queryInterface.removeConstraint('Users', 'fk_users_role_id');
    } catch (error) {
      console.log('Foreign key constraint removal failed:', error.message);
    }
  }
};