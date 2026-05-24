const mongoose = require('mongoose');

const bloodBankSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide blood bank name'],
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  contactNumber: {
    type: String,
    required: [true, 'Please provide contact number'],
    maxlength: 15
  },
  email: {
    type: String,
    lowercase: true,
    trim: true
  },
  address: {
    type: String,
    required: [true, 'Please provide address'],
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
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  stock: {
    APlus: { type: Number, default: 0 },
    AMinus: { type: Number, default: 0 },
    BPlus: { type: Number, default: 0 },
    BMinus: { type: Number, default: 0 },
    OPlus: { type: Number, default: 0 },
    OMinus: { type: Number, default: 0 },
    ABPlus: { type: Number, default: 0 },
    ABMinus: { type: Number, default: 0 }
  },
  operatingHours: {
    open: {
      type: String,
      default: '09:00'
    },
    close: {
      type: String,
      default: '18:00'
    }
  },
  isOpenToday: {
    type: Boolean,
    default: true
  },
  facilities: [{
    type: String
  }],
  verified: {
    type: Boolean,
    default: false
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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
bloodBankSchema.index({ location: '2dsphere' });

// Virtual for total blood units
bloodBankSchema.virtual('totalUnits').get(function() {
  return Object.values(this.stock).reduce((total, units) => total + units, 0);
});

// Method to check blood availability
bloodBankSchema.methods.isBloodAvailable = function(bloodGroup, units = 1) {
  const groupKey = bloodGroup.replace('+', 'Plus').replace('-', 'Minus');
  return this.stock[groupKey] >= units;
};

// Method to update stock
bloodBankSchema.methods.updateStock = async function(bloodGroup, units, operation = 'add') {
  const groupKey = bloodGroup.replace('+', 'Plus').replace('-', 'Minus');
  
  if (operation === 'add') {
    this.stock[groupKey] += units;
  } else if (operation === 'subtract') {
    if (this.stock[groupKey] < units) {
      throw new Error('Insufficient blood stock');
    }
    this.stock[groupKey] -= units;
  }
  
  this.updatedAt = Date.now();
  return await this.save();
};

// Ensure virtuals are included when converting to JSON
bloodBankSchema.set('toJSON', { virtuals: true });
bloodBankSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('BloodBank', bloodBankSchema);