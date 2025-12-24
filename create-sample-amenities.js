const { BusAmenity, Bus, BusAmenityMapping } = require('./models');

async function createSampleAmenities() {
    try {
        console.log('Creating sample bus amenities...');

        // Create sample amenities
        const amenities = await BusAmenity.bulkCreate([
            {
                name: 'Wi-Fi',
                description: 'Free wireless internet access throughout the journey',
                icon: 'wifi',
                isActive: true
            },
            {
                name: 'USB Charging Ports',
                description: 'USB ports available at each seat for device charging',
                icon: 'usb',
                isActive: true
            },
            {
                name: 'Air Conditioning',
                description: 'Climate controlled environment for passenger comfort',
                icon: 'ac',
                isActive: true
            },
            {
                name: 'Entertainment System',
                description: 'Individual screens with movies, music, and games',
                icon: 'entertainment',
                isActive: true
            },
            {
                name: 'Reclining Seats',
                description: 'Comfortable seats that recline for better rest',
                icon: 'seat',
                isActive: true
            },
            {
                name: 'Reading Lights',
                description: 'Individual reading lights at each seat',
                icon: 'light',
                isActive: true
            },
            {
                name: 'Onboard Toilet',
                description: 'Clean toilet facilities available onboard',
                icon: 'toilet',
                isActive: true
            },
            {
                name: 'Snack Service',
                description: 'Complimentary snacks and beverages during travel',
                icon: 'snack',
                isActive: true
            },
            {
                name: 'Blankets & Pillows',
                description: 'Comfortable blankets and pillows provided',
                icon: 'pillow',
                isActive: true
            },
            {
                name: 'GPS Tracking',
                description: 'Real-time bus location tracking for passenger safety',
                icon: 'gps',
                isActive: true
            }
        ], { 
            ignoreDuplicates: true,
            returning: true 
        });

        console.log(`Created ${amenities.length} amenities`);

        // Get existing buses
        const buses = await Bus.findAll();
        console.log(`Found ${buses.length} buses`);

        if (buses.length > 0) {
            // Assign different amenities to each bus
            for (let i = 0; i < buses.length; i++) {
                const bus = buses[i];
                
                // Assign 5-8 random amenities to each bus
                const numAmenities = Math.floor(Math.random() * 4) + 5; // 5-8 amenities
                const shuffledAmenities = amenities.sort(() => 0.5 - Math.random());
                const selectedAmenities = shuffledAmenities.slice(0, numAmenities);

                for (const amenity of selectedAmenities) {
                    try {
                        await BusAmenityMapping.create({
                            busId: bus.id,
                            amenityId: amenity.id,
                            isAvailable: Math.random() > 0.1, // 90% chance of being available
                            additionalInfo: Math.random() > 0.7 ? 'Premium quality' : null
                        });
                    } catch (error) {
                        // Skip if mapping already exists
                        if (!error.name.includes('Unique')) {
                            console.error(`Error assigning amenity ${amenity.name} to bus ${bus.name}:`, error.message);
                        }
                    }
                }

                console.log(`Assigned ${selectedAmenities.length} amenities to bus: ${bus.name}`);
            }
        }

        console.log('Sample amenities created and assigned successfully!');
        
        // Display summary
        const summary = await BusAmenity.findAll({
            include: [{
                model: Bus,
                as: 'buses',
                through: {
                    attributes: ['isAvailable', 'additionalInfo']
                },
                attributes: ['id', 'name']
            }]
        });

        console.log('\n=== AMENITIES SUMMARY ===');
        summary.forEach(amenity => {
            console.log(`${amenity.name}: Assigned to ${amenity.buses.length} buses`);
        });

    } catch (error) {
        console.error('Error creating sample amenities:', error);
    }
}

// Run if called directly
if (require.main === module) {
    createSampleAmenities().then(() => {
        console.log('Done!');
        process.exit(0);
    }).catch(err => {
        console.error(err);
        process.exit(1);
    });
}

module.exports = { createSampleAmenities };