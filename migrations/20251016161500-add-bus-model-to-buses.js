'use strict';
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Buses', 'busModel', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'Bus/Coach model e.g., Marcopolo G7, Zhongtong, Yutong D12, Yutong F12+'
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Buses', 'busModel');
  }
};