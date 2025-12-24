const { Station, Route } = require('../models');

exports.getAllStations = async (req, res) => {
  try {
    const stations = await Station.findAll({ include: Route });
    res.json(stations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch stations' });
  }
};

exports.createStation = async (req, res) => {
  try {
    const newStation = await Station.create(req.body);
    res.status(201).json(newStation);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create station' });
  }
};

exports.getStationById = async (req, res) => {
  try {
    const station = await Station.findByPk(req.params.id, { include: Route });
    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }
    res.json(station);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch station' });
  }
};

exports.updateStation = async (req, res) => {
  try {
    const station = await Station.findByPk(req.params.id);
    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }
    await station.update(req.body);
    res.json(station);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update station' });
  }
};

exports.deleteStation = async (req, res) => {
  try {
    const station = await Station.findByPk(req.params.id);
    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }
    await station.destroy();
    res.json({ message: 'Station deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete station' });
  }
};
