// server.js - Backend Server with Express and MongoDB
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require("dotenv").config({ path: ".env.local" });

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pharmacy';

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// Medicine Schema
const medicineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Painkiller', 'Antibiotic', 'Antiviral', 'Vitamin', 'Supplement', 'Antiseptic', 'Other']
  },
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  expiryDate: {
    type: Date,
    required: true
  },
  addedDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Medicine Model
const Medicine = mongoose.model('Medicine', medicineSchema);

// ==================== API ROUTES ====================

// GET all medicines
app.get('/api/medicines', async (req, res) => {
  try {
    const medicines = await Medicine.find().sort({ addedDate: -1 });
    res.json({
      success: true,
      data: medicines
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching medicines',
      error: error.message
    });
  }
});

// GET single medicine by ID
app.get('/api/medicines/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found'
      });
    }
    res.json({
      success: true,
      data: medicine
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching medicine',
      error: error.message
    });
  }
});

// POST create new medicine
app.post('/api/medicines', async (req, res) => {
  try {
    const { name, category, quantity, expiryDate } = req.body;

    // Validation
    if (!name || !category || quantity === undefined || !expiryDate) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    const medicine = new Medicine({
      name,
      category,
      quantity,
      expiryDate
    });

    await medicine.save();

    res.status(201).json({
      success: true,
      message: 'Medicine added successfully',
      data: medicine
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating medicine',
      error: error.message
    });
  }
});

// PUT update medicine
app.put('/api/medicines/:id', async (req, res) => {
  try {
    const { name, category, quantity, expiryDate } = req.body;

    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      { name, category, quantity, expiryDate },
      { new: true, runValidators: true }
    );

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found'
      });
    }

    res.json({
      success: true,
      message: 'Medicine updated successfully',
      data: medicine
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating medicine',
      error: error.message
    });
  }
});

// DELETE medicine
app.delete('/api/medicines/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndDelete(req.params.id);

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found'
      });
    }

    res.json({
      success: true,
      message: 'Medicine deleted successfully',
      data: medicine
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting medicine',
      error: error.message
    });
  }
});

// GET statistics
app.get('/api/statistics', async (req, res) => {
  try {
    const total = await Medicine.countDocuments();
    const outOfStock = await Medicine.countDocuments({ quantity: 0 });
    const inStock = await Medicine.countDocuments({ quantity: { $gt: 0 } });
    
    // Medicines expiring in next 30 days
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    const expiringSoon = await Medicine.countDocuments({
      expiryDate: { $lte: thirtyDaysFromNow },
      quantity: { $gt: 0 }
    });

    res.json({
      success: true,
      data: {
        total,
        inStock,
        outOfStock,
        expiringSoon
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: err.message
  });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 API available at http://localhost:${PORT}/api`);
});
