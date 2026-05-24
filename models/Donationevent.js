const mongoose = require('mongoose');

const donationEventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide event title'],
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BloodBank',
    required: [true, 'Please provide organizer']
  },
  organizedBy: {
    type: String,
    trim: true
  },
  location: {
    venueName: {
      type: String,
      required: true,
      trim: true
    },
    address: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      required: true,
      trim: true
    },
    state: {
      type: String,
      required: true,
      trim: true
    },
    zipCode: {
      type: String
    },
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true
      }
    }
  },
  startDate: {
    type: Date,
    required: [true, 'Please provide start date']
  },
  endDate: {
    type: Date,
    required: [true, 'Please provide end date']
  },
  startTime: {
    type: String
  },
  endTime: {
    type: String
  },
  targetUnits: {
    type: Number,
    default: 100,
    min: 1
  },
  collectedUnits: {
    type: Number,
    default: 0,
    min: 0
  },
  registeredDonors: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  maxDonors: {
    type: Number,
    default: 500
  },
  status: {
    type: String,
    enum: {
      values: ['upcoming', 'ongoing', 'completed', 'cancelled'],
      message: 'Please provide valid status'
    },
    default: 'upcoming'
  },
  contactPerson: {
    name: {
      type: String,
      trim: true
    },
    phone: {
      type: String,
      maxlength: 15
    },
    email: {
      type: String,
      lowercase: true,
      trim: true
    }
  },
  requirements: [{
    type: String
  }],
  facilities: [{
    type: String
  }],
  image: {
    type: String
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  allowWalkIns: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Create 2dsphere index for geospatial queries
donationEventSchema.index({ 'location.coordinates': '2dsphere' });

// Index for faster queries
donationEventSchema.index({ status: 1, startDate: 1 });

// Virtual for registration count
donationEventSchema.virtual('registeredCount').get(function() {
  return this.registeredDonors.length;
});

// Virtual for availability
donationEventSchema.virtual('spotsAvailable').get(function() {
  return this.maxDonors - this.registeredDonors.length;
});

// Virtual for is full
donationEventSchema.virtual('isFull').get(function() {
  return this.registeredDonors.length >= this.maxDonors;
});

// Virtual for progress percentage
donationEventSchema.virtual('progressPercentage').get(function() {
  if (this.targetUnits === 0) return 0;
  return Math.round((this.collectedUnits / this.targetUnits) * 100);
});

// Method to check if event is active
donationEventSchema.methods.isActive = function() {
  const now = new Date();
  return now >= this.startDate && now <= this.endDate;
};

// Method to register donor
donationEventSchema.methods.registerDonor = async function(userId) {
  if (this.registeredDonors.includes(userId)) {
    throw new Error('Already registered for this event');
  }
  
  if (this.isFull) {
    throw new Error('Event is full');
  }
  
  this.registeredDonors.push(userId);
  this.updatedAt = Date.now();
  return await this.save();
};

// Method to unregister donor
donationEventSchema.methods.unregisterDonor = async function(userId) {
  this.registeredDonors = this.registeredDonors.filter(
    id => id.toString() !== userId.toString()
  );
  this.updatedAt = Date.now();
  return await this.save();
};

// Method to update collected units
donationEventSchema.methods.updateCollectedUnits = async function(units) {
  this.collectedUnits += units;
  this.updatedAt = Date.now();
  return await this.save();
};

// Method to check if donor is registered
donationEventSchema.methods.isDonorRegistered = function(userId) {
  return this.registeredDonors.some(
    id => id.toString() === userId.toString()
  );
};

// Ensure virtuals are included
donationEventSchema.set('toJSON', { virtuals: true });
donationEventSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('DonationEvent', donationEventSchema);