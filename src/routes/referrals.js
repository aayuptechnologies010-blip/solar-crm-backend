const router = require('express').Router();
const Lead = require('../models/Lead');
const { protect } = require('../middleware/auth');

// GET /api/referrals — Fetch list of all referrers and their referred leads
router.get('/', protect, async (req, res) => {
  try {
    // Find all leads where source is Referral or referrerName exists
    const filter = {
      $or: [
        { source: 'Referral' },
        { referrerName: { $exists: true, $ne: '' } }
      ]
    };

    const leads = await Lead.find(filter)
      .select('name phone status value requiredKw referrerName referrerPhone rewardAmount rewardStatus createdAt')
      .sort({ createdAt: -1 })
      .lean();

    // Group by Referrer Phone / Name to get aggregate stats
    const referrerMap = {};

    leads.forEach(lead => {
      const refKey = (lead.referrerPhone || lead.referrerName || 'Unknown').trim();
      if (!referrerMap[refKey]) {
        referrerMap[refKey] = {
          referrerName: lead.referrerName || 'Anonymous',
          referrerPhone: lead.referrerPhone || '—',
          totalReferred: 0,
          wonCount: 0,
          totalReward: 0,
          paidReward: 0,
          pendingReward: 0,
          leads: []
        };
      }

      const ref = referrerMap[refKey];
      ref.totalReferred += 1;
      if (lead.status === 'Won') ref.wonCount += 1;

      const reward = Number(lead.rewardAmount) || 0;
      ref.totalReward += reward;

      if (lead.rewardStatus === 'Paid') {
        ref.paidReward += reward;
      } else {
        ref.pendingReward += reward;
      }

      ref.leads.push(lead);
    });

    const summary = Object.values(referrerMap);

    res.json({
      summary,
      totalReferrers: summary.length,
      allReferredLeads: leads
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/referrals/status/:leadId — Mark reward as Paid or Pending
router.patch('/status/:leadId', protect, async (req, res) => {
  try {
    const { rewardStatus } = req.body;
    if (!['Pending', 'Paid'].includes(rewardStatus)) {
      return res.status(400).json({ message: 'Invalid reward status' });
    }

    const updated = await Lead.findByIdAndUpdate(
      req.params.leadId,
      { rewardStatus },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: 'Lead not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUBLIC LOOKUP: GET /api/referrals/lookup?phone=9876543210
// Jo banda refer de raha hai, wo apna mobile number daal kar apna sara details & status dekh sakta hai
router.get('/lookup', async (req, res) => {
  try {
    const { phone } = req.query;
    if (!phone) return res.status(400).json({ message: 'Mobile number required' });

    const cleanPhone = phone.trim();
    const leads = await Lead.find({
      $or: [
        { referrerPhone: cleanPhone },
        { phone: cleanPhone }
      ]
    }).select('name phone status value requiredKw referrerName referrerPhone rewardAmount rewardStatus createdAt').lean();

    let totalReward = 0;
    let paidReward = 0;
    let pendingReward = 0;

    leads.forEach(l => {
      const r = Number(l.rewardAmount) || 0;
      totalReward += r;
      if (l.rewardStatus === 'Paid') paidReward += r;
      else pendingReward += r;
    });

    res.json({
      phone: cleanPhone,
      referrerName: leads[0]?.referrerName || 'Valued Partner',
      totalReferred: leads.length,
      wonDeals: leads.filter(l => l.status === 'Won').length,
      totalReward,
      paidReward,
      pendingReward,
      leads
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

