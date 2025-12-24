const { Passenger } = require('../models');

exports.getAllPassengers = async (req, res) => {
  try {
    const passengers = await Passenger.findAll();
    res.json(passengers);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch passengers' });
  }
};

exports.createPassenger = async (req, res) => {
  try {
    const passenger = await Passenger.create(req.body);
    res.status(201).json(passenger);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create passenger' });
  }
};

exports.getPassengerById = async (req, res) => {
  try {
    const passenger = await Passenger.findByPk(req.params.id);
    if (!passenger) {
      return res.status(404).json({ message: 'Passenger not found' });
    }
    res.json(passenger);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch passenger' });
  }
};

exports.updatePassenger = async (req, res) => {
  try {
    const passenger = await Passenger.findByPk(req.params.id);
    if (!passenger) {
      return res.status(404).json({ message: 'Passenger not found' });
    }
    await passenger.update(req.body);
    res.json(passenger);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update passenger' });
  }
};

exports.deletePassenger = async (req, res) => {
  try {
    const passenger = await Passenger.findByPk(req.params.id);
    if (!passenger) {
      return res.status(404).json({ message: 'Passenger not found' });
    }
    await passenger.destroy();
    res.json({ message: 'Passenger deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete passenger' });
  }
};
