const express = require('express');
const router = express.Router();
const BloodRequest = require('../models/BloodRequest');
const middleware = require('../middleware/auth');

// @route   POST api/requests
// @desc    Create a new blood request
// @access  Private
router.post('/', middleware.protect, async (req, res) => {
  try {
    const { bloodGroup, units, urgency, location, contactPhone, patientName } = req.body;

    // Create request
    const request = await BloodRequest.create({
      requester: req.user._id, // Automatically link to logged-in user
      bloodGroup,
      units,
      urgency,
      location, // Should be { coordinates: [lng, lat], address: "..." }
      contactPhone,
      patientName,
      // Set expiry to 24 hours from now
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });

    res.status(201).json(request);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @route   GET api/requests
// @desc    Get all requests
// @access  Public
router.get('/', async (req, res) => {
  try {
    // Populate requester details so we see who asked for blood
    const requests = await BloodRequest.find({ status: { $ne: 'fulfilled' } })
      .populate('requester', 'name phone bloodGroup')
      .sort({ urgency: 1, createdAt: -1 }); // Sort Urgent first
    
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET api/requests/urgent
// @desc    Get only urgent/critical requests
// @access  Public
router.get('/urgent', async (req, res) => {
  try {
    const requests = await BloodRequest.find({
      urgency: { $in: ['urgent', 'critical'] },
      status: 'pending'
    })
    .populate('requester', 'name phone')
    .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH api/requests/:id/status
// @desc    Update request status (e.g., fulfill it)
// @access  Private
router.patch('/:id/status', middleware.protect, async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id);

    if (request) {
      request.status = req.body.status; // e.g., 'fulfilled', 'cancelled'
      if (req.body.status === 'fulfilled') {
        request.fulfilledAt = Date.now();
      }
      const updatedRequest = await request.save();
      res.json(updatedRequest);
    } else {
      res.status(404).json({ message: 'Request not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;