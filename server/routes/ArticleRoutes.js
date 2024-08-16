const express = require("express");
const Article = require("../models/Article");
const router = express.Router();

// get all articles
router.get("/", async (req, res) => {
  try {
    const articles = await Article.find();
    res.json(articles);
  } catch (error) {
    res.status(500).json({ message: error.message });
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
    span: req.body.span,
    gpx_file: req.body.gpx_file,
    content: req.body.content,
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
    article.span = req.body.span;
    article.gpx_file = req.body.gpx_file;
    article.content = req.body.content;
    const updatedArticle = await article.save();
    res.json(updatedArticle);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

//delete an article
router.delete("/:id", async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });
    await article.remove();
    res.json({ message: "Article deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
// In this file, we have defined the routes for the articles. We have imported the Article model and express, and created a router object. We have defined the following routes:
