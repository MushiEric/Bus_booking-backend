const { Route, Station, RouteStation, sequelize } = require('./models');

const createRouteStationData = async () => {
    try {
        // Start a transaction
        const transaction = await sequelize.transaction();

        try {
            // Create stations for Arusha route
            const arushaStations = [
                { name: 'Arusha Terminal', type: 'terminal', location: 'Arusha', address: 'Main Bus Terminal, Arusha', isTerminal: true },
                { name: 'Saa Nane', type: 'stop', location: 'Arusha', address: 'Saa Nane Area, Arusha', isTerminal: false },
                { name: 'Kwa Mrombo', type: 'stop', location: 'Arusha', address: 'Kwa Mrombo, Arusha', isTerminal: false },
                { name: 'Avic Town', type: 'stop', location: 'Arusha', address: 'Avic Town, Arusha', isTerminal: false },
                { name: 'Tengeru', type: 'stop', location: 'Arusha', address: 'Tengeru Market, Arusha', isTerminal: false }
            ];

            // Create stations for Dar es Salaam route
            const darStations = [
                { name: 'Ubungo Terminal', type: 'terminal', location: 'Dar es Salaam', address: 'Ubungo Bus Terminal, Dar es Salaam', isTerminal: true },
                { name: 'Kimara', type: 'stop', location: 'Dar es Salaam', address: 'Kimara, Dar es Salaam', isTerminal: false },
                { name: 'Goba', type: 'stop', location: 'Dar es Salaam', address: 'Goba, Dar es Salaam', isTerminal: false },
                { name: 'Mwenge', type: 'stop', location: 'Dar es Salaam', address: 'Mwenge, Dar es Salaam', isTerminal: false }
            ];

            // Create intermediate stations
            const intermediateStations = [
                { name: 'Korogwe Station', type: 'stop', location: 'Korogwe', address: 'Korogwe Town Center', isTerminal: false },
                { name: 'Mombo Junction', type: 'stop', location: 'Mombo', address: 'Mombo Junction', isTerminal: false },
                { name: 'Same Bus Stop', type: 'stop', location: 'Same', address: 'Same Town Center', isTerminal: false },
                { name: 'Moshi Terminal', type: 'terminal', location: 'Moshi', address: 'Moshi Bus Terminal', isTerminal: true }
            ];

            const allStations = [...darStations, ...intermediateStations, ...arushaStations];

            console.log('Creating stations...');
            const createdStations = [];
            
            for (const stationData of allStations) {
                const [station, created] = await Station.findOrCreate({
                    where: { name: stationData.name },
                    defaults: stationData,
                    transaction
                });
                createdStations.push(station);
                if (created) {
                    console.log(`✅ Created station: ${station.name}`);
                } else {
                    console.log(`ℹ️  Station already exists: ${station.name}`);
                }
            }

            // Get the existing route (Dar es Salaam → Arusha)
            const route = await Route.findOne({
                where: { 
                    fromLocation: 'Dar es Salaam',
                    toLocation: 'Arusha'
                },
                transaction
            });

            if (!route) {
                console.log('❌ Route not found. Please create the Dar es Salaam → Arusha route first.');
                await transaction.rollback();
                return;
            }

            console.log(`Found route: ${route.fromLocation} → ${route.toLocation}`);

            // Create route-station relationships for the Dar → Arusha route
            const routeStationData = [
                // Dar es Salaam stations
                { stationName: 'Ubungo Terminal', sequenceOrder: 1, distanceFromStart: 0, travelTimeFromStart: 0, fare: 0 },
                { stationName: 'Kimara', sequenceOrder: 2, distanceFromStart: 15, travelTimeFromStart: 25, fare: 2000 },
                { stationName: 'Goba', sequenceOrder: 3, distanceFromStart: 35, travelTimeFromStart: 50, fare: 3500 },
                { stationName: 'Mwenge', sequenceOrder: 4, distanceFromStart: 45, travelTimeFromStart: 65, fare: 4500 },
                
                // Intermediate stops
                { stationName: 'Korogwe Station', sequenceOrder: 5, distanceFromStart: 180, travelTimeFromStart: 180, fare: 12000 },
                { stationName: 'Mombo Junction', sequenceOrder: 6, distanceFromStart: 250, travelTimeFromStart: 240, fare: 15000 },
                { stationName: 'Same Bus Stop', sequenceOrder: 7, distanceFromStart: 320, travelTimeFromStart: 300, fare: 18000 },
                { stationName: 'Moshi Terminal', sequenceOrder: 8, distanceFromStart: 380, travelTimeFromStart: 360, fare: 22000 },
                
                // Arusha stations
                { stationName: 'Tengeru', sequenceOrder: 9, distanceFromStart: 420, travelTimeFromStart: 390, fare: 24000 },
                { stationName: 'Avic Town', sequenceOrder: 10, distanceFromStart: 450, travelTimeFromStart: 410, fare: 24500 },
                { stationName: 'Kwa Mrombo', sequenceOrder: 11, distanceFromStart: 470, travelTimeFromStart: 425, fare: 25000 },
                { stationName: 'Saa Nane', sequenceOrder: 12, distanceFromStart: 490, travelTimeFromStart: 440, fare: 25000 },
                { stationName: 'Arusha Terminal', sequenceOrder: 13, distanceFromStart: 500, travelTimeFromStart: 450, fare: 25000 }
            ];

            console.log('\nCreating route-station relationships...');
            
            for (const rsData of routeStationData) {
                const station = createdStations.find(s => s.name === rsData.stationName);
                
                if (station) {
                    const [routeStation, created] = await RouteStation.findOrCreate({
                        where: { 
                            routeId: route.id,
                            stationId: station.id
                        },
                        defaults: {
                            routeId: route.id,
                            stationId: station.id,
                            sequenceOrder: rsData.sequenceOrder,
                            distanceFromStart: rsData.distanceFromStart,
                            travelTimeFromStart: rsData.travelTimeFromStart,
                            fare: rsData.fare
                        },
                        transaction
                    });

                    if (created) {
                        console.log(`✅ Added ${station.name} to route (sequence: ${rsData.sequenceOrder}, fare: ${rsData.fare} TSH)`);
                    } else {
                        console.log(`ℹ️  Route-station relationship already exists for ${station.name}`);
                    }
                } else {
                    console.log(`❌ Station not found: ${rsData.stationName}`);
                }
            }

            await transaction.commit();
            console.log('\n🎉 Route-station data created successfully!');
            
            // Display summary
            const routeStations = await RouteStation.findAll({
                where: { routeId: route.id },
                include: [{
                    model: Station,
                    as: 'station'
                }],
                order: [['sequenceOrder', 'ASC']]
            });

            console.log(`\n📋 Route Summary: ${route.fromLocation} → ${route.toLocation}`);
            console.log('Station Sequence:');
            routeStations.forEach((rs, index) => {
                console.log(`${rs.sequenceOrder}. ${rs.station.name} - ${rs.fare} TSH (${rs.distanceFromStart}km, ${rs.travelTimeFromStart}min)`);
            });

        } catch (error) {
            await transaction.rollback();
            throw error;
        }

    } catch (error) {
        console.error('❌ Error creating route-station data:', error);
        process.exit(1);
    }
};

// Run the script
createRouteStationData()
    .then(() => {
        console.log('\n✅ Script completed successfully');
        process.exit(0);
    })
    .catch((error) => {
        console.error('❌ Script failed:', error);
        process.exit(1);
    });