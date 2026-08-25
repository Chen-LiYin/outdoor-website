const express = require("express");
const Article = require("../models/Article");
const router = express.Router();

// get all articles (optionally filter by status / tag)
router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.tag) filter.tags = req.query.tag;
    const articles = await Article.find(filter).sort({ start_date: -1 });
    res.json(articles);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// get related articles (must come before /:id so "related" isn't parsed as an id)
router.get("/:id/related", async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });

    let related = await Article.find({
      _id: { $ne: article._id },
      status: "published",
      tags: { $in: article.tags },
    })
      .sort({ start_date: -1 })
      .limit(4);

    if (related.length === 0) {
      related = await Article.find({ _id: { $ne: article._id }, status: "published" })
        .sort({ start_date: -1 })
        .limit(4);
    }

    res.json(related);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

//get a single article by id
router.get("/:id", async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });
    res.json(article);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

//create a new article
router.post("/", async (req, res) => {
  const article = new Article({
    title: req.body.title,
    start_date: req.body.start_date,
    end_date: req.body.end_date,
    summary: req.body.summary,
    image: req.body.image,
    tags: req.body.tags,
    gpx_file: req.body.gpx_file,
    content: req.body.content,
    status: req.body.status,
  });
  try {
    const newArticle = await article.save();
    res.status(201).json(newArticle);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

//update an article
router.patch("/:id", async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });
    article.title = req.body.title;
    article.start_date = req.body.start_date;
    article.end_date = req.body.end_date;
    article.summary = req.body.summary;
    article.image = req.body.image;
    article.tags = req.body.tags;
    article.gpx_file = req.body.gpx_file;
    article.content = req.body.content;
    article.status = req.body.status;
    const updatedArticle = await article.save();
    res.json(updatedArticle);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

//delete an article
router.delete("/:id", async (req, res) => {
  try {
    const article = await Article.findByIdAndDelete(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });
    res.json({ message: "Article deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
