const express = require('express');
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all transactions for logged-in user
router.get('/', auth, async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user.id }).sort({ date: -1, createdAt: -1 });
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching transactions' });
  }
});

// Add new transaction
router.post('/', auth, async (req, res) => {
  try {
    const { title, amount, type, category, date, notes } = req.body;
    const newTx = new Transaction({
      user: req.user.id,
      title,
      amount: Number(amount),
      type,
      category,
      date: date || Date.now(),
      notes
    });
    const savedTx = await newTx.save();
    res.status(201).json(savedTx);
  } catch (err) {
    res.status(400).json({ message: 'Error adding transaction', error: err.message });
  }
});

// Update transaction
router.put('/:id', auth, async (req, res) => {
  try {
    const tx = await Transaction.findOne({ _id: req.params.id, user: req.user.id });
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });

    const { title, amount, type, category, date, notes } = req.body;
    tx.title = title ?? tx.title;
    tx.amount = amount !== undefined ? Number(amount) : tx.amount;
    tx.type = type ?? tx.type;
    tx.category = category ?? tx.category;
    tx.date = date ?? tx.date;
    tx.notes = notes ?? tx.notes;

    const updated = await tx.save();
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: 'Error updating transaction' });
  }
});

// Delete transaction
router.delete('/:id', auth, async (req, res) => {
  try {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ message: 'Transaction deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting transaction' });
  }
});

module.exports = router;