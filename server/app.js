const express = require("express");
const connectDB = require("./config/db");
const articleRoutes = require("./routes/ArticleRoutes"); // import the article routes
require("dotenv").config();

const app = express();

//connect to mongodb
connectDB();

//Middleware
app.use(express.json());

//Routes
app.use("/api/articles", articleRoutes);

//start the server
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
