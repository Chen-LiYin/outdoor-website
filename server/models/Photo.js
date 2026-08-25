const mongoose = require("mongoose");

const PhotoSchema = new mongoose.Schema({
  url: { type: String, required: true },
  title: { type: String, required: true },
});

const Photo = mongoose.model("Photo", PhotoSchema);
module.exports = Photo;
