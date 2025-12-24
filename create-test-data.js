// Create test data script for trip search testing
const { Bus, Route, Trip, Station } = require('./models');

async function createTestData() {
    try {
        console.log('🚀 Creating test data for trip search...\n');

        // Create a route with simple location names
        console.log('📍 Creating test route...');
        const route = await Route.create({
            fromLocation: 'Dar es Salaam',
            toLocation: 'Arusha', 
            distance: 635,
            travelTime: '8 hours'
        });
        console.log('✅ Route created:', route.id);

        // Create test bus if it doesn't exist
        console.log('🚌 Creating test bus...');
        const bus = await Bus.create({
            name: 'Smart Bus 002',
            licensePlate: 'T456DEF',
            capacity: 50,
            type: 'standard'
        });
        console.log('✅ Bus created:', bus.id);

        // Create multiple trips for different dates
        console.log('🗓️ Creating test trips...');
        
        const trips = [
            {
                busId: bus.id,
                routeId: route.id,
                departureDate: '2025-10-16',
                departureTime: '08:00:00',
                arrivalTime: '16:00:00',
                price: 25000,
                availableSeats: 48
            },
            {
                busId: bus.id,
                routeId: route.id,
                departureDate: '2025-10-17',
                departureTime: '09:00:00',
                arrivalTime: '17:00:00',
                price: 27000,
                availableSeats: 50
            },
            {
                busId: bus.id,
                routeId: route.id,
                departureDate: '2025-10-18',
                departureTime: '07:30:00',
                arrivalTime: '15:30:00',
                price: 25000,
                availableSeats: 45
            }
        ];

        const createdTrips = [];
        for (let tripData of trips) {
            const trip = await Trip.create(tripData);
            createdTrips.push(trip);
            console.log(`✅ Trip created for ${trip.departureDate}: ID ${trip.id}`);
        }

        console.log('\n🎉 Test data created successfully!');
        console.log(`📊 Created: ${createdTrips.length} trips`);
        console.log(`🚍 Route: ${route.fromLocation} → ${route.toLocation}`);
        console.log('🔍 You can now search for trips using:');
        console.log('   - from: Dar es Salaam');
        console.log('   - to: Arusha');
        console.log('   - dates: 2025-10-16, 2025-10-17, 2025-10-18');

    } catch (error) {
        console.error('❌ Error creating test data:', error);
    }
}

// Run the script
createTestData().then(() => {
    console.log('\n✨ Test data creation complete!');
    process.exit(0);
}).catch(console.error);