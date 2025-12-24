'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // First, let's populate roleId based on existing role values for consistency
    // Get all role records to map role names to IDs
    const [roles] = await queryInterface.sequelize.query(
      'SELECT id, name FROM Roles'
    );
    
    const roleMap = {};
    roles.forEach(role => {
      roleMap[role.name] = role.id;
    });
    
    // Update users who don't have roleId set based on their role column
    for (const [roleName, roleId] of Object.entries(roleMap)) {
      await queryInterface.sequelize.query(
        'UPDATE Users SET roleId = :roleId WHERE role = :roleName AND roleId IS NULL',
        {
          replacements: { roleId, roleName },
          type: queryInterface.sequelize.QueryTypes.UPDATE
        }
      );
    }
    
    // Remove the redundant role column
    await queryInterface.removeColumn('Users', 'role');
    
    console.log('Successfully removed redundant role column from Users table');
  },

  async down(queryInterface, Sequelize) {
    // Re-add the role column
    await queryInterface.addColumn('Users', 'role', {
      type: Sequelize.ENUM('customer', 'admin', 'operator'),
      allowNull: false,
      defaultValue: 'customer'
    });
    
    // Populate role column based on roleId
    const [roles] = await queryInterface.sequelize.query(
      'SELECT id, name FROM Roles'
    );
    
    for (const role of roles) {
      await queryInterface.sequelize.query(
        'UPDATE Users SET role = :roleName WHERE roleId = :roleId',
        {
          replacements: { roleName: role.name, roleId: role.id },
          type: queryInterface.sequelize.QueryTypes.UPDATE
        }
      );
    }
    
    console.log('Successfully restored role column in Users table');
  }
};