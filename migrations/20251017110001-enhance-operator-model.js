'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Add userId to Operators table to link with User
    await queryInterface.addColumn('Operators', 'userId', {
      type: Sequelize.INTEGER,
      allowNull: true,
      unique: true,
      references: {
        model: 'Users',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    // Add TIN number field
    await queryInterface.addColumn('Operators', 'tinNumber', {
      type: Sequelize.STRING(9),
      allowNull: true,
      unique: true
    });

    // Rename some fields to match schema
    await queryInterface.renameColumn('Operators', 'companyName', 'company_name');
    await queryInterface.renameColumn('Operators', 'businessLicense', 'license_number');
    await queryInterface.renameColumn('Operators', 'contactPhone', 'contact_phone');
    await queryInterface.renameColumn('Operators', 'contactAddress', 'office_address');
    
    // Add operator_email field
    await queryInterface.addColumn('Operators', 'operator_email', {
      type: Sequelize.STRING,
      allowNull: true
    });

    // Add indexes
    await queryInterface.addIndex('Operators', ['userId']);
    await queryInterface.addIndex('Operators', ['tinNumber']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('Operators', ['tinNumber']);
    await queryInterface.removeIndex('Operators', ['userId']);
    
    await queryInterface.removeColumn('Operators', 'operator_email');
    await queryInterface.renameColumn('Operators', 'office_address', 'contactAddress');
    await queryInterface.renameColumn('Operators', 'contact_phone', 'contactPhone');
    await queryInterface.renameColumn('Operators', 'license_number', 'businessLicense');
    await queryInterface.renameColumn('Operators', 'company_name', 'companyName');
    await queryInterface.removeColumn('Operators', 'tinNumber');
    await queryInterface.removeColumn('Operators', 'userId');
  }
};