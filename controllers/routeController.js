const { Route, Station } = require('../models');

exports.getAllRoutes = async (req, res) => {
  try {
    const routes = await Route.findAll({ 
      include: [
        { model: Station, as: 'fromStation' },
        { model: Station, as: 'toStation' }
      ]
    });
    res.json(routes);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch routes' });
  }
};

exports.createRoute = async (req, res) => {
  try {
    const route = await Route.create(req.body);
    res.status(201).json(route);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create route' });
  }
};

exports.getRouteById = async (req, res) => {
  try {
    const route = await Route.findByPk(req.params.id, {
      include: [
        { model: Station, as: 'fromStation' },
        { model: Station, as: 'toStation' }
      ]
    });
    if (!route) {
      return res.status(404).json({ error: 'Route not found' });
    }
    res.json(route);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch route' });
  }
};

exports.updateRoute = async (req, res) => {
  try {
    const [updated] = await Route.update(req.body, {
      where: { id: req.params.id }
    });
    if (!updated) {
      return res.status(404).json({ error: 'Route not found' });
    }
    const route = await Route.findByPk(req.params.id);
    res.json(route);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update route' });
  }
};

exports.deleteRoute = async (req, res) => {
  try {
    const deleted = await Route.destroy({
      where: { id: req.params.id }
    });
    if (!deleted) {
      return res.status(404).json({ error: 'Route not found' });
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete route' });
  }
};
