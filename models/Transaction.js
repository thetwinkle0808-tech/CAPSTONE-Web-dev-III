const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  amount: { type: Number, required: true },
  type: { type: String, enum: ['income', 'expense'], required: true },
  category: {
    type: String,
    required: true,
    enum: ['Salary', 'Freelance', 'Investments', 'Food & Dining', 'Rent & Utilities', 'Shopping', 'Travel', 'Entertainment', 'Health', 'Other']
  },
  date: { type: Date, default: Date.now },
  notes: { type: String, trim: true, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);