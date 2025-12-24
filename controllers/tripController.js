const { Trip, Route, Bus, Station, Seat, RouteStation, BusAmenity, BusAmenityMapping, Region } = require('../models');
const moment = require('moment');
const { Sequelize,Op, fn, col } = require('sequelize');

exports.getAllTrips = async (req, res) => {
  try {
    const trips = await Trip.findAll({ include: Route });
    res.json(trips);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch trips' });
  }
};

exports.createTrip = async (req, res) => {
  try {
    const newTrip = await Trip.create(req.body);
    res.status(201).json(newTrip);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create trip' });
  }
};

exports.getTripById = async (req, res) => {
  try {
    const trip = await Trip.findByPk(req.params.id, { include: Route });
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }
    res.json(trip);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch trip' });
  }
};

exports.updateTrip = async (req, res) => {
  try {
    const trip = await Trip.findByPk(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }
    await trip.update(req.body);
    res.json(trip);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update trip' });
  }
};

exports.deleteTrip = async (req, res) => {
  try {
    const trip = await Trip.findByPk(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }
    await trip.destroy();
    res.json({ message: 'Trip deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete trip' });
  }
};




exports.searchTrips = async (req, res) => {
    try {
        const { from, to, date, boardingStationId, droppingStationId } = req.query;

        if (!date) {
            return res.status(400).json({ message: 'Date parameter is required' });
        }

        const cleanedDate = date.trim();
        console.log('Received date:', cleanedDate);

        const parsedDate = moment(cleanedDate, 'YYYY-MM-DD', true);
        if (!parsedDate.isValid()) {
            console.log('Invalid date format:', cleanedDate);
            return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD format' });
        }

        const formattedDate = parsedDate.format('YYYY-MM-DD');

        // Build search criteria
        let searchCriteria = {
            where: {
                [Op.and]: [
                    Sequelize.where(fn('DATE', col('departureDate')), formattedDate)
                ]
            }
        };

        // Include models
        let includeModels = [
            {
                model: Bus,
                as: 'bus',
                attributes: ['name', 'licensePlate', 'description', 'capacity', 'busModel', 'operator'],
                include: [
                    {
                        model: BusAmenity,
                        as: 'amenities',
                        through: {
                            model: BusAmenityMapping,
                            as: 'mapping',
                            attributes: ['isAvailable', 'additionalInfo'],
                            where: { isAvailable: true }
                        },
                        attributes: ['id', 'name', 'description', 'icon'],
                        required: false
                    }
                ]
            },
            {
                model: Seat,
                as: 'seats',
                attributes: ['id', 'seatNumber', 'status']
            }
        ];

        // Route inclusion with region-based filtering
        let routeInclude = {
            model: Route,
            as: 'route',
            attributes: ['id', 'name', 'distance', 'travelTime', 'fromRegionId', 'toRegionId'],
            include: [
                {
                    model: Region,
                    as: 'fromRegion',
                    attributes: ['id', 'name', 'code']
                },
                {
                    model: Region,
                    as: 'toRegion',
                    attributes: ['id', 'name', 'code']
                },
                {
                    model: RouteStation,
                    as: 'routeStations',
                    include: [{
                        model: Station,
                        as: 'station',
                        attributes: ['id', 'name', 'address', 'isTerminal', 'regionId'],
                        include: [{
                            model: Region,
                            as: 'region',
                            attributes: ['name', 'code']
                        }]
                    }],
                    order: [['sequenceOrder', 'ASC']]
                }
            ]
        };

        // Add region filtering to the main WHERE clause if needed
        if (from && to) {
            // Check if from/to are region IDs or names
            const isNumeric = (value) => !isNaN(value) && !isNaN(parseFloat(value));
            
            if (isNumeric(from) && isNumeric(to)) {
                // Filter by region IDs
                routeInclude.where = {
                    fromRegionId: from,
                    toRegionId: to
                };
            }
            // For name-based search, we'll filter after getting results
        }

        includeModels.push(routeInclude);
        searchCriteria.include = includeModels;

        // Fetch trips
        const trips = await Trip.findAll(searchCriteria);

        let filteredTrips = trips;

        // Filter by region names if they're not numeric
        if (from && to && trips.length > 0) {
            const isNumeric = (value) => !isNaN(value) && !isNaN(parseFloat(value));
            
            if (!isNumeric(from) || !isNumeric(to)) {
                filteredTrips = trips.filter(trip => {
                    const fromMatch = isNumeric(from) || (trip.route && trip.route.fromRegion && 
                        trip.route.fromRegion.name.toLowerCase().includes(from.toLowerCase()));
                    const toMatch = isNumeric(to) || (trip.route && trip.route.toRegion && 
                        trip.route.toRegion.name.toLowerCase().includes(to.toLowerCase()));
                    
                    return fromMatch && toMatch;
                });
            }
        }

        // If specific boarding/dropping stations are requested, filter further
        if (boardingStationId || droppingStationId) {
            filteredTrips = trips.filter(trip => {
                const routeStations = trip.route.routeStations;
                
                let validTrip = true;

                if (boardingStationId) {
                    const boardingStation = routeStations.find(rs => rs.stationId == boardingStationId);
                    if (!boardingStation) validTrip = false;
                }

                if (droppingStationId && validTrip) {
                    const droppingStation = routeStations.find(rs => rs.stationId == droppingStationId);
                    if (!droppingStation) validTrip = false;
                    
                    // Ensure dropping station comes after boarding station
                    if (boardingStationId) {
                        const boardingStation = routeStations.find(rs => rs.stationId == boardingStationId);
                        if (droppingStation.sequenceOrder <= boardingStation.sequenceOrder) {
                            validTrip = false;
                        }
                    }
                }

                return validTrip;
            });
        }

        if (filteredTrips.length === 0) {
            return res.status(404).json({ 
                message: 'No trips found for the specified criteria' 
            });
        }

        // Calculate fare if boarding and dropping stations are specified
        const tripsWithFare = filteredTrips.map(trip => {
            let calculatedFare = null;
            
            if (boardingStationId && droppingStationId) {
                const routeStations = trip.route.routeStations;
                const boardingStation = routeStations.find(rs => rs.stationId == boardingStationId);
                const droppingStation = routeStations.find(rs => rs.stationId == droppingStationId);
                
                if (boardingStation && droppingStation) {
                    // Simple fare calculation: difference in fare from start
                    calculatedFare = (droppingStation.fare || 0) - (boardingStation.fare || 0);
                }
            }

            return {
                ...trip.toJSON(),
                calculatedFare,
                boardingStationId: boardingStationId || null,
                droppingStationId: droppingStationId || null
            };
        });

        res.json({ 
            status: 'OK', 
            data: tripsWithFare,
            searchCriteria: {
                date: formattedDate,
                from,
                to,
                boardingStationId,
                droppingStationId
            }
        });
    } catch (error) {
        console.error('Error fetching trips:', error);
        res.status(500).json({ error: 'An error occurred while fetching trips' });
    }
};
