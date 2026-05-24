const express = require('express');
const router = express.Router();
const DonationEvent = require('../models/Donationevent');
const middleware = require('../middleware/auth');

// @route   GET api/events
// @desc    Get all events
// @access  Public
router.get('/', async (req, res) => {
  try {
    const events = await DonationEvent.find({})
      .populate('organizer', 'name contactNumber')
      .sort({ startDate: 1 });
    
    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET api/events/nearby
// @desc    Get events near user
// @access  Public
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lng, maxDist = 50000 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ message: 'Coordinates required' });
    }

    // Query nested coordinates field
    const events = await DonationEvent.find({
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseInt(maxDist),
        },
      },
    }).populate('organizer', 'name');

    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST api/events
// @desc    Create a donation event
// @access  Private (Admin/Hospital)
router.post('/', middleware.protect, async (req, res) => {
  try {
    // Assuming req.body contains title, location, startDate, etc.
    const event = new DonationEvent(req.body);
    const createdEvent = await event.save();
    res.status(201).json(createdEvent);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @route   POST api/events/:id/register
// @desc    Register a user for an event
// @access  Private
router.post('/:id/register', middleware.protect, async (req, res) => {
  try {
    const event = await DonationEvent.findById(req.params.id);

    if (event) {
      // Check if already registered
      if (event.registeredDonors.includes(req.user._id)) {
        return res.status(400).json({ message: 'Already registered for this event' });
      }

      // Add user to list
      event.registeredDonors.push(req.user._id);
      await event.save();
      
      res.json({ message: 'Successfully registered for event' });
    } else {
      res.status(404).json({ message: 'Event not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;