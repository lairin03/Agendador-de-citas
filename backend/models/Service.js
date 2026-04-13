const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  duration: { type: Number, required: true, min: 1 },
  description: { type: String, trim: true, default: '' }
});

module.exports = mongoose.model('Service', serviceSchema);
