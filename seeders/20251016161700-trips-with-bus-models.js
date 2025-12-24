'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Get bus IDs first
    const [buses] = await queryInterface.sequelize.query(`
      SELECT id, name FROM Buses WHERE licensePlate IN ('T123 ABC', 'T456 DEF', 'T789 GHI', 'T321 JKL', 'T654 MNO', 'T987 PQR')
    `);

    // Get route IDs  
    const [routes] = await queryInterface.sequelize.query(`
      SELECT id, name FROM Routes WHERE name IN ('Dar es Salaam - Arusha Express', 'Dar es Salaam - Tanga Coastal', 'Dar es Salaam - Mwanza Express')
    `);

    if (buses.length > 0 && routes.length > 0) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const dayAfterTomorrow = new Date();
      dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

      await queryInterface.bulkInsert('Trips', [
        // Dar to Arusha trips
        {
          busId: buses[0].id, // Dar Express 001 (Marcopolo G7)
          routeId: routes.find(r => r.name.includes('Arusha'))?.id || 1,
          departureDate: tomorrow.toISOString().split('T')[0],
          departureTime: '06:00:00',
          arrivalTime: '14:00:00',
          price: 35000.00,
          availableSeats: 45,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          busId: buses[1].id, // Kilimanjaro Express 205 (Yutong ZK6129HCA)
          routeId: routes.find(r => r.name.includes('Arusha'))?.id || 1,
          departureDate: tomorrow.toISOString().split('T')[0],
          departureTime: '08:30:00',
          arrivalTime: '16:30:00',
          price: 32000.00,
          availableSeats: 49,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          busId: buses[2].id, // Scandinavian 101 (Scania K410 Marcopolo G7)
          routeId: routes.find(r => r.name.includes('Arusha'))?.id || 1,
          departureDate: dayAfterTomorrow.toISOString().split('T')[0],
          departureTime: '07:00:00',
          arrivalTime: '15:00:00',
          price: 40000.00,
          availableSeats: 44,
          createdAt: new Date(),
          updatedAt: new Date()
        },

        // Dar to Tanga trips
        {
          busId: buses[3].id, // Hood Bus 007 (Yutong ZK6122H9)
          routeId: routes.find(r => r.name.includes('Tanga'))?.id || 2,
          departureDate: tomorrow.toISOString().split('T')[0],
          departureTime: '09:00:00',
          arrivalTime: '14:00:00',
          price: 22000.00,
          availableSeats: 52,
          createdAt: new Date(),
          updatedAt: new Date()
        },

        // Dar to Mwanza trips  
        {
          busId: buses[4].id, // Tahmeed Transport 301 (Zhongtong LCK6129H)
          routeId: routes.find(r => r.name.includes('Mwanza'))?.id || 3,
          departureDate: tomorrow.toISOString().split('T')[0],
          departureTime: '05:30:00',
          arrivalTime: '17:30:00',
          price: 45000.00,
          availableSeats: 48,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          busId: buses[5].id, // Fresh Ya Mtumba 102 (Yutong ZK6876H)
          routeId: routes.find(r => r.name.includes('Mwanza'))?.id || 3,
          departureDate: dayAfterTomorrow.toISOString().split('T')[0],
          departureTime: '06:00:00',
          arrivalTime: '18:00:00',
          price: 43000.00,
          availableSeats: 46,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ], { ignoreDuplicates: true });

      console.log('Trips with bus models seeded successfully');
    } else {
      console.log('No buses or routes found, skipping trip creation');
    }
  },

  down: async (queryInterface, Sequelize) => {
    // Delete trips created by this seeder
    await queryInterface.bulkDelete('Trips', {
      price: {
        [Sequelize.Op.in]: [35000, 32000, 40000, 22000, 45000, 43000]
      }
    }, {});
  }
};