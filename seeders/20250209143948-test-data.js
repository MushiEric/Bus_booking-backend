'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.bulkInsert('Routes', [{
      fromLocation: 'Dar es Salaam',
      toLocation: 'Morogoro',
      distance: 200,
      travelTime: '3 hours',
      createdAt: new Date(),
      updatedAt: new Date()
    }], {});

    await queryInterface.bulkInsert('Buses', [{
      name: 'SAMA luxury',
      licensePlate: 'TEJS 778',
      description: 'High Class',
      operator:"Sama Ltd",
      capacity: 52,
      createdAt: new Date(),
      updatedAt: new Date(),

      name: 'Marangu Coach',
      licensePlate: 'DPS 938',
      description: 'Semi Luxury with WiFi',
      operator:"Marangu Coach investment",
      capacity: 50,
      createdAt: new Date(),
      updatedAt: new Date(),

      name: 'lIM SAFARI',
      licensePlate: 'EAK 480',
      description: 'Semi Luxury with WiFi',
      operator:"Comfort Plus investment",
      capacity: 50,
      createdAt: new Date(),
      updatedAt: new Date(),

      name: 'ASANTE RABI',
      licensePlate: 'EHZ 258',
      operator:"Asante Rabi",
      description: 'VP',
      capacity: 50,
      createdAt: new Date(),
      updatedAt: new Date(),

      name: 'Comfort Plus',
      licensePlate: 'CMPL-1234',
      description: 'Semi Luxury with WiFi',
      operator:"Comfort Plus investment",
      capacity: 50,
      createdAt: new Date(),
      updatedAt: new Date(),

      name: 'Comfort Plus',
      licensePlate: 'CMPL-1234',
      description: 'Semi Luxury with WiFi',
      operator:"Comfort Plus investment",
      capacity: 50,
      createdAt: new Date(),
      updatedAt: new Date()
    }], {});

    await queryInterface.bulkInsert('Trips', [{
      departureDate: '2025-02-18',
      departureTime: '06:00:00',
      arrivalTime: '12:00:00',
      price: 31000,
      availableSeats: 40,
      busId: 1,
      routeId: 1,
      createdAt: new Date(),
      updatedAt: new Date()
    }], {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('Trips', null, {});
    await queryInterface.bulkDelete('Buses', null, {});
    await queryInterface.bulkDelete('Routes', null, {});
  }
};
