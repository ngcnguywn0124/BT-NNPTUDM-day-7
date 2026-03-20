var express = require('express');
var router = express.Router();
let Inventory = require('../schemas/inventory');
let mongoose = require('mongoose');

// GET all inventories with product join
router.get('/', async function(req, res, next) {
  try {
    let result = await Inventory.find({}).populate('product');
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET inventory by ID with product join
router.get('/:id', async function(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid ID' });
    }
    let result = await Inventory.findById(req.params.id).populate('product');
    if (result) {
      res.status(200).json(result);
    } else {
      res.status(404).json({ message: 'Inventory not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add stock POST /api/v1/inventory/add_stock { "product": "id", "quantity": 10 }
router.post('/add_stock', async function(req, res, next) {
  try {
    const { product, quantity } = req.body;
    if (!mongoose.Types.ObjectId.isValid(product) || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'Invalid product ID or quantity (must be positive integer)' });
    }
    let result = await Inventory.findOneAndUpdate(
      { product: product },
      { $inc: { stock: quantity } },
      { new: true, upsert: false }
    ).populate('product');
    if (result) {
      res.status(200).json(result);
    } else {
      res.status(404).json({ message: 'Inventory not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Remove stock POST /api/v1/inventory/remove_stock { "product": "id", "quantity": 5 }
router.post('/remove_stock', async function(req, res, next) {
  try {
    const { product, quantity } = req.body;
    if (!mongoose.Types.ObjectId.isValid(product) || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'Invalid product ID or quantity (must be positive integer)' });
    }
    let inventory = await Inventory.findOne({ product: product });
    if (!inventory || inventory.stock < quantity) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }
    let result = await Inventory.findOneAndUpdate(
      { product: product },
      { $inc: { stock: -quantity } },
      { new: true }
    ).populate('product');
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reservation POST /api/v1/inventory/reservation { "product": "id", "quantity": 3 }
router.post('/reservation', async function(req, res, next) {
  try {
    const { product, quantity } = req.body;
    if (!mongoose.Types.ObjectId.isValid(product) || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'Invalid product ID or quantity (must be positive integer)' });
    }
    let inventory = await Inventory.findOne({ product: product });
    if (!inventory || inventory.stock < quantity) {
      return res.status(400).json({ message: 'Insufficient stock for reservation' });
    }
    let result = await Inventory.findOneAndUpdate(
      { product: product },
      { $inc: { stock: -quantity, reserved: quantity } },
      { new: true }
    ).populate('product');
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Sold POST /api/v1/inventory/sold { "product": "id", "quantity": 2 }
router.post('/sold', async function(req, res, next) {
  try {
    const { product, quantity } = req.body;
    if (!mongoose.Types.ObjectId.isValid(product) || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'Invalid product ID or quantity (must be positive integer)' });
    }
    let inventory = await Inventory.findOne({ product: product });
    if (!inventory || inventory.reserved < quantity) {
      return res.status(400).json({ message: 'Insufficient reserved stock' });
    }
    let result = await Inventory.findOneAndUpdate(
      { product: product },
      { $inc: { reserved: -quantity, soldCount: quantity } },
      { new: true }
    ).populate('product');
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
