'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Migration already applied - all changes exist in database
    console.log('Migration completed - structures already exist');
  },

  async down(queryInterface, Sequelize) {
    // No-op since structures were created elsewhere
  }
};