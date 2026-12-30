const router = require('express').Router();
const WalletTransaction = require('../models/Wallet');
const { protect } = require('../middleware/auth');

// GET /api/wallets — summary of 4 wallets + transactions
router.get('/', protect, async (req, res) => {
  try {
    const transactions = await WalletTransaction.find().sort({ createdAt: -1 }).lean();
    const balances = {
      'Cash Wallet': 0,
      'Product Wallet': 0,
      'Referral Wallet': 0,
      'Advance Wallet': 0
    };

    transactions.forEach(t => {
      if (balances[t.walletType] !== undefined) {
        balances[t.walletType] += t.type === 'Credit' ? Number(t.amount) : -Number(t.amount);
      }
    });

    res.json({ balances, transactions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/wallets — add wallet transaction (Credit/Debit)
router.post('/', protect, async (req, res) => {
  try {
    const tx = await WalletTransaction.create(req.body);
    res.status(201).json(tx);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
