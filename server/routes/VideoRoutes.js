const express = require("express");
const router = express.Router();
const Video = require("../models/Video");

// create a new video
router.post("/", async (req, res) => {
  try {
    const video = new Video(req.body);
    await video.save();
    res.status(201).json(video);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// get all videos
router.get("/", async (req, res) => {
  try {
    const videos = await Video.find();
    if (!video) return res.status(404).json({ message: "video not found" });
    res.status(200).json(videos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// delete a video
router.delete("/:id", async (req, res) => {
  try {
    const video = await Video.findByIdAndDelete(req.params.id);
    if (!video) return res.status(404).json({ message: "video not found" });
    res.status(200).json(video);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
