const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  assignedTo:  { type: String, required: true },
  assignedBy:  { type: String, default: '' },
  branch:      { type: String, default: '' },
  priority:    { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  dueDate:     { type: String, default: '' },
  status:      { type: String, enum: ['Assigned', 'Accepted', 'Completed'], default: 'Assigned' },
}, { timestamps: true });

module.exports = mongoose.model('Task', taskSchema);
