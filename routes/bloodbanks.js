const express = require('express');
const router = express.Router();
const BloodBank = require('../models/BloodBank');
const middleware = require('../middleware/auth');

// @route   GET api/bloodbanks
// @desc    Get all blood banks
// @access  Public
router.get('/', async (req, res) => {
  try {
    const bloodBanks = await BloodBank.find({});
    res.json(bloodBanks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET api/bloodbanks/nearby
// @desc    Get blood banks near specific coordinates
// @access  Public
router.get('/nearby', async (req, res) => {
  try {
    // Get lat and long from query params: /api/bloodbanks/nearby?lat=22.57&lng=88.36
    const { lat, lng, maxDist = 50000 } = req.query; // Default max distance 50km

    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and Longitude are required' });
    }

    // MongoDB Geospatial Query
    const bloodBanks = await BloodBank.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseInt(maxDist), // Distance in meters
        },
      },
    });

    res.json(bloodBanks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST api/bloodbanks
// @desc    Create a new blood bank
// @access  Private (Admin only usually)
router.post('/', middleware.protect, async (req, res) => {
  try {
    const bloodBank = new BloodBank(req.body);
    const createdBank = await bloodBank.save();
    res.status(201).json(createdBank);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @route   PUT api/bloodbanks/:id/stock
// @desc    Update blood stock levels
// @access  Private (Hospital/Admin)
router.put('/:id/stock', middleware.protect, async (req, res) => {
  try {
    const { stock } = req.body; // Expecting object like { APlus: 10, OPlus: 5 }
    
    const bloodBank = await BloodBank.findById(req.params.id);
    
    if (bloodBank) {
      bloodBank.stock = { ...bloodBank.stock, ...stock };
      bloodBank.updatedAt = Date.now();
      const updatedBank = await bloodBank.save();
      res.json(updatedBank);
    } else {
      res.status(404).json({ message: 'Blood bank not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;