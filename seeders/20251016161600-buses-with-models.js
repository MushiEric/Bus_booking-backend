'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.bulkInsert('Buses', [
      {
        name: 'Dar Express 001',
        licensePlate: 'T123 ABC',
        capacity: 45,
        description: 'Luxury coach with AC and entertainment system',
        operator: 'Dar Express Ltd',
        busModel: 'Marcopolo G7 1800 DD',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Kilimanjaro Express 205',
        licensePlate: 'T456 DEF',
        capacity: 49,
        description: 'Semi-luxury coach with reclining seats',
        operator: 'Kilimanjaro Express',
        busModel: 'Yutong ZK6129HCA',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Scandinavian 101',
        licensePlate: 'T789 GHI',
        capacity: 44,
        description: 'Premium coach with WiFi and USB charging',
        operator: 'Scandinavian Express',
        busModel: 'Scania K410 Marcopolo G7',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Hood Bus 007',
        licensePlate: 'T321 JKL',
        capacity: 52,
        description: 'Comfortable coach for long distance travel',
        operator: 'Hood Bus Services',
        busModel: 'Yutong ZK6122H9',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Tahmeed Transport 301',
        licensePlate: 'T654 MNO',
        capacity: 48,
        description: 'Modern coach with entertainment and refreshments',
        operator: 'Tahmeed Transport',
        busModel: 'Zhongtong LCK6129H',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Fresh Ya Mtumba 102',
        licensePlate: 'T987 PQR',
        capacity: 46,
        description: 'Reliable coach for intercity transport',
        operator: 'Fresh Ya Mtumba',
        busModel: 'Yutong ZK6876H',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Sumry Express 401',
        licensePlate: 'T159 STU',
        capacity: 50,
        description: 'Executive coach with spacious seating',
        operator: 'Sumry Express',
        busModel: 'Marcopolo Paradiso G7 1350',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Riverside Shuttle 601',
        licensePlate: 'T753 VWX',
        capacity: 35,
        description: 'Compact coach for regional routes',
        operator: 'Riverside Shuttles',
        busModel: 'Yutong ZK6906H',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], { ignoreDuplicates: true });

    console.log('Buses with models seeded successfully');
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('Buses', {
      licensePlate: {
        [Sequelize.Op.in]: ['T123 ABC', 'T456 DEF', 'T789 GHI', 'T321 JKL', 'T654 MNO', 'T987 PQR', 'T159 STU', 'T753 VWX']
      }
    }, {});
  }
};