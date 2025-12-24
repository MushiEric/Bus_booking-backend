const { BusAmenity, Bus, BusAmenityMapping } = require('../models');

// Get all amenities
exports.getAllAmenities = async (req, res) => {
  try {
    const amenities = await BusAmenity.findAll({
      where: { isActive: true },
      order: [['name', 'ASC']]
    });
    res.json({ status: 'OK', data: amenities });
  } catch (error) {
    console.error('Error fetching amenities:', error);
    res.status(500).json({ error: 'Failed to fetch amenities' });
  }
};

// Create new amenity
exports.createAmenity = async (req, res) => {
  try {
    const { name, description, icon } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Amenity name is required' });
    }

    const amenity = await BusAmenity.create({
      name: name.trim(),
      description: description?.trim(),
      icon: icon?.trim(),
      isActive: true
    });

    res.status(201).json({ status: 'OK', data: amenity });
  } catch (error) {
    console.error('Error creating amenity:', error);
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'An amenity with this name already exists' });
    }
    
    res.status(500).json({ error: 'Failed to create amenity' });
  }
};

// Update amenity
exports.updateAmenity = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, icon, isActive } = req.body;

    const amenity = await BusAmenity.findByPk(id);
    if (!amenity) {
      return res.status(404).json({ message: 'Amenity not found' });
    }

    await amenity.update({
      name: name?.trim() || amenity.name,
      description: description?.trim() || amenity.description,
      icon: icon?.trim() || amenity.icon,
      isActive: isActive !== undefined ? isActive : amenity.isActive
    });

    res.json({ status: 'OK', data: amenity });
  } catch (error) {
    console.error('Error updating amenity:', error);
    res.status(500).json({ error: 'Failed to update amenity' });
  }
};

// Delete amenity (soft delete by setting isActive to false)
exports.deleteAmenity = async (req, res) => {
  try {
    const { id } = req.params;

    const amenity = await BusAmenity.findByPk(id);
    if (!amenity) {
      return res.status(404).json({ message: 'Amenity not found' });
    }

    await amenity.update({ isActive: false });
    res.json({ message: 'Amenity deleted successfully' });
  } catch (error) {
    console.error('Error deleting amenity:', error);
    res.status(500).json({ error: 'Failed to delete amenity' });
  }
};

// Add amenity to bus
exports.addAmenityToBus = async (req, res) => {
  try {
    const { busId, amenityId, isAvailable = true, additionalInfo } = req.body;

    if (!busId || !amenityId) {
      return res.status(400).json({ message: 'Both busId and amenityId are required' });
    }

    // Check if bus exists
    const bus = await Bus.findByPk(busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    // Check if amenity exists
    const amenity = await BusAmenity.findByPk(amenityId);
    if (!amenity) {
      return res.status(404).json({ message: 'Amenity not found' });
    }

    // Check if mapping already exists
    const existingMapping = await BusAmenityMapping.findOne({
      where: { busId, amenityId }
    });

    if (existingMapping) {
      return res.status(400).json({ message: 'This amenity is already assigned to this bus' });
    }

    // Create the mapping
    const mapping = await BusAmenityMapping.create({
      busId,
      amenityId,
      isAvailable,
      additionalInfo: additionalInfo?.trim()
    });

    // Return the mapping with amenity details
    const mappingWithDetails = await BusAmenityMapping.findByPk(mapping.id, {
      include: [
        {
          model: BusAmenity,
          as: 'amenity',
          attributes: ['id', 'name', 'description', 'icon']
        }
      ]
    });

    res.status(201).json({ status: 'OK', data: mappingWithDetails });
  } catch (error) {
    console.error('Error adding amenity to bus:', error);
    res.status(500).json({ error: 'Failed to add amenity to bus' });
  }
};

// Remove amenity from bus
exports.removeAmenityFromBus = async (req, res) => {
  try {
    const { busId, amenityId } = req.params;

    const mapping = await BusAmenityMapping.findOne({
      where: { busId, amenityId }
    });

    if (!mapping) {
      return res.status(404).json({ message: 'Amenity mapping not found for this bus' });
    }

    await mapping.destroy();
    res.json({ message: 'Amenity removed from bus successfully' });
  } catch (error) {
    console.error('Error removing amenity from bus:', error);
    res.status(500).json({ error: 'Failed to remove amenity from bus' });
  }
};

// Get all amenities for a specific bus
exports.getBusAmenities = async (req, res) => {
  try {
    const { busId } = req.params;

    const bus = await Bus.findByPk(busId, {
      include: [
        {
          model: BusAmenity,
          as: 'amenities',
          through: {
            model: BusAmenityMapping,
            as: 'mapping',
            attributes: ['isAvailable', 'additionalInfo']
          },
          attributes: ['id', 'name', 'description', 'icon']
        }
      ]
    });

    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    res.json({ 
      status: 'OK', 
      data: {
        busId: bus.id,
        busName: bus.name,
        amenities: bus.amenities
      }
    });
  } catch (error) {
    console.error('Error fetching bus amenities:', error);
    res.status(500).json({ error: 'Failed to fetch bus amenities' });
  }
};

// Update amenity status for a bus
exports.updateBusAmenity = async (req, res) => {
  try {
    const { busId, amenityId } = req.params;
    const { isAvailable, additionalInfo } = req.body;

    const mapping = await BusAmenityMapping.findOne({
      where: { busId, amenityId }
    });

    if (!mapping) {
      return res.status(404).json({ message: 'Amenity mapping not found for this bus' });
    }

    await mapping.update({
      isAvailable: isAvailable !== undefined ? isAvailable : mapping.isAvailable,
      additionalInfo: additionalInfo !== undefined ? additionalInfo?.trim() : mapping.additionalInfo
    });

    const updatedMapping = await BusAmenityMapping.findByPk(mapping.id, {
      include: [
        {
          model: BusAmenity,
          as: 'amenity',
          attributes: ['id', 'name', 'description', 'icon']
        }
      ]
    });

    res.json({ status: 'OK', data: updatedMapping });
  } catch (error) {
    console.error('Error updating bus amenity:', error);
    res.status(500).json({ error: 'Failed to update bus amenity' });
  }
};