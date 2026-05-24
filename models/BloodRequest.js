const mongoose = require('mongoose');

const bloodRequestSchema = new mongoose.Schema({
  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Please provide requester']
  },
  hospital: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BloodBank'
  },
  patientName: {
    type: String,
    required: [true, 'Please provide patient name'],
    trim: true
  },
  patientAge: {
    type: Number,
    min: 0,
    max: 150
  },
  bloodGroup: {
    type: String,
    required: [true, 'Please provide blood group'],
    enum: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']
  },
  units: {
    type: Number,
    required: [true, 'Please provide number of units'],
    min: 1,
    max: 10
  },
  urgency: {
    type: String,
    enum: {
      values: ['normal', 'urgent', 'critical'],
      message: 'Please provide valid urgency level'
    },
    default: 'normal'
  },
  reason: {
    type: String,
    trim: true,
    maxlength: 500
  },
  medicalDetails: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  status: {
    type: String,
    enum: {
      values: ['pending', 'in-progress', 'fulfilled', 'cancelled', 'expired'],
      message: 'Please provide valid status'
    },
    default: 'pending'
  },
  contactPhone: {
    type: String,
    required: [true, 'Please provide contact phone'],
    maxlength: 15
  },
  contactEmail: {
    type: String,
    lowercase: true,
    trim: true
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    },
    address: {
      type: String,
      trim: true
    },
    city: {
      type: String,
      trim: true
    },
    hospitalName: {
      type: String,
      trim: true
    }
  },
  fulfilledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BloodBank'
  },
  fulfilledAt: {
    type: Date
  },
  donorAssigned: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: [{
    text: String,
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

// Create 2dsphere index for geospatial queries
bloodRequestSchema.index({ location: '2dsphere' });

// Index for faster queries
bloodRequestSchema.index({ status: 1, urgency: 1, createdAt: -1 });
bloodRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for time remaining
bloodRequestSchema.virtual('timeRemaining').get(function() {
  return this.expiresAt - Date.now();
});

// Virtual for is expired
bloodRequestSchema.virtual('isExpired').get(function() {
  return Date.now() > this.expiresAt;
});

// Method to check if request is urgent
bloodRequestSchema.methods.isUrgent = function() {
  return this.urgency === 'urgent' || this.urgency === 'critical';
};

// Method to fulfill request
bloodRequestSchema.methods.fulfill = async function(bloodBankId) {
  this.status = 'fulfilled';
  this.fulfilledBy = bloodBankId;
  this.fulfilledAt = Date.now();
  return await this.save();
};

// Method to cancel request
bloodRequestSchema.methods.cancel = async function() {
  this.status = 'cancelled';
  return await this.save();
};

// Method to add note
bloodRequestSchema.methods.addNote = async function(text, userId) {
  this.notes.push({
    text,
    addedBy: userId
  });
  return await this.save();
};

// Ensure virtuals are included
bloodRequestSchema.set('toJSON', { virtuals: true });
bloodRequestSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);