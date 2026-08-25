const express = require("express");
const router = express.Router();
const QA = require("../models/QA");

// Create a new QA
router.post("/", async (req, res) => {
  try {
    const qa = new QA(req.body);
    await qa.save();
    res.status(201).json(qa);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get all QAs
router.get("/", async (req, res) => {
  try {
    const qas = await QA.find();
    res.status(200).json(qas);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update a QA by ID
router.put("/:id", async (req, res) => {
  try {
    const qa = await QA.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!qa) return res.status(404).json({ message: "QA not found" });
    res.status(200).json(qa);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a QA by ID
router.delete("/:id", async (req, res) => {
  try {
    const qa = await QA.findByIdAndDelete(req.params.id);
    if (!qa) return res.status(404).json({ message: "QA not found" });
    res.status(200).json({ message: "QA deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
