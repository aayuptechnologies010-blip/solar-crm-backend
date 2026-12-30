const mongoose = require('mongoose');

const walletTransactionSchema = new mongoose.Schema({
  walletType: {
    type: String,
    enum: ['Cash Wallet', 'Product Wallet', 'Referral Wallet', 'Advance Wallet'],
    required: true
  },
  type: { type: String, enum: ['Credit', 'Debit'], required: true },
  amount: { type: Number, required: true },
  userName: { type: String, default: '' },
  reference: { type: String, default: '' },
  description: { type: String, default: '' },
  date: { type: String, default: () => new Date().toISOString().split('T')[0] }
}, { timestamps: true });

module.exports = mongoose.model('WalletTransaction', walletTransactionSchema);
