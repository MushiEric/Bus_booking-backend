const { Region, Station } = require('../models');

const regionController = {
  // Get all regions with their stations
  getAllRegions: async (req, res) => {
    try {
      const regions = await Region.findAll({
        where: { isActive: true },
        include: [
          {
            model: Station,
            as: 'stations',
            attributes: ['id', 'name', 'address', 'isTerminal', 'operatorId']
          }
        ],
        order: [['name', 'ASC']]
      });

      res.json({
        success: true,
        data: regions,
        message: 'Regions retrieved successfully'
      });
    } catch (error) {
      console.error('Error fetching regions:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching regions',
        error: error.message
      });
    }
  },

  // Get region by ID with stations
  getRegionById: async (req, res) => {
    try {
      const { id } = req.params;
      
      const region = await Region.findByPk(id, {
        include: [
          {
            model: Station,
            as: 'stations',
            attributes: ['id', 'name', 'address', 'isTerminal', 'operatorId']
          }
        ]
      });

      if (!region) {
        return res.status(404).json({
          success: false,
          message: 'Region not found'
        });
      }

      res.json({
        success: true,
        data: region,
        message: 'Region retrieved successfully'
      });
    } catch (error) {
      console.error('Error fetching region:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching region',
        error: error.message
      });
    }
  },

  // Create new region
  createRegion: async (req, res) => {
    try {
      const { name, code, description } = req.body;

      if (!name || !code) {
        return res.status(400).json({
          success: false,
          message: 'Name and code are required'
        });
      }

      const region = await Region.create({
        name,
        code: code.toUpperCase(),
        description
      });

      res.status(201).json({
        success: true,
        data: region,
        message: 'Region created successfully'
      });
    } catch (error) {
      console.error('Error creating region:', error);
      
      if (error.name === 'SequelizeUniqueConstraintError') {
        return res.status(400).json({
          success: false,
          message: 'Region name or code already exists'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Error creating region',
        error: error.message
      });
    }
  },

  // Update region
  updateRegion: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, code, description, isActive } = req.body;

      const region = await Region.findByPk(id);

      if (!region) {
        return res.status(404).json({
          success: false,
          message: 'Region not found'
        });
      }

      await region.update({
        name: name || region.name,
        code: code ? code.toUpperCase() : region.code,
        description: description !== undefined ? description : region.description,
        isActive: isActive !== undefined ? isActive : region.isActive
      });

      res.json({
        success: true,
        data: region,
        message: 'Region updated successfully'
      });
    } catch (error) {
      console.error('Error updating region:', error);
      
      if (error.name === 'SequelizeUniqueConstraintError') {
        return res.status(400).json({
          success: false,
          message: 'Region name or code already exists'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Error updating region',
        error: error.message
      });
    }
  },

  // Delete region (soft delete - set isActive to false)
  deleteRegion: async (req, res) => {
    try {
      const { id } = req.params;

      const region = await Region.findByPk(id);

      if (!region) {
        return res.status(404).json({
          success: false,
          message: 'Region not found'
        });
      }

      // Check if region has stations
      const stationCount = await Station.count({ where: { regionId: id } });
      
      if (stationCount > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete region that has stations. Please reassign or delete stations first.'
        });
      }

      await region.update({ isActive: false });

      res.json({
        success: true,
        message: 'Region deactivated successfully'
      });
    } catch (error) {
      console.error('Error deleting region:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting region',
        error: error.message
      });
    }
  },

  // Get stations by region for boarding/dropping selection
  getRegionStations: async (req, res) => {
    try {
      const { regionId } = req.params;
      const { operatorId } = req.query; // Optional: filter by operator

      let whereClause = { regionId };
      if (operatorId) {
        whereClause.operatorId = operatorId;
      }

      const stations = await Station.findAll({
        where: whereClause,
        include: [
          {
            model: Region,
            as: 'region',
            attributes: ['name', 'code']
          }
        ],
        order: [['isTerminal', 'DESC'], ['name', 'ASC']]
      });

      res.json({
        success: true,
        data: stations,
        message: 'Region stations retrieved successfully'
      });
    } catch (error) {
      console.error('Error fetching region stations:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching region stations',
        error: error.message
      });
    }
  }
};

module.exports = regionController;