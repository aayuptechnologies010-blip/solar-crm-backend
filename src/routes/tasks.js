const router = require('express').Router();
const Task = require('../models/Task');
const { protect } = require('../middleware/auth');

// GET /api/tasks — role-based task list
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'Sales Executive' || req.user.role === 'Installer') {
      filter.assignedTo = req.user.name;
    } else if (req.user.role === 'Branch Admin' && req.user.branch) {
      filter.branch = { $regex: req.user.branch, $options: 'i' };
    }
    const tasks = await Task.find(filter).sort({ createdAt: -1 }).lean();
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tasks — create & assign task (Super Admin, Admin, Branch Admin)
router.post('/', protect, async (req, res) => {
  try {
    if (!['Super Admin', 'Admin', 'Branch Admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to assign tasks' });
    }
    const task = await Task.create({
      ...req.body,
      assignedBy: req.user.name,
      branch: req.body.branch || req.user.branch || ''
    });
    res.status(201).json(task);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/tasks/:id — update task status (Accept / Complete)
router.patch('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
