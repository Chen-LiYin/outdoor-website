const mongoose = require("mongoose");

const qaSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
});

const QA = mongoose.model("QA", qaSchema);

module.exports = QA;
