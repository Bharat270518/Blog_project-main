const path = require('path');
const express = require("express");
const mongoose = require("mongoose");
const cookieparsar = require("cookie-parser");
const methodOverride = require("method-override");


const Blog = require("./models/blog");
const User = require("./models/user");

const userRoute = require('./routes/user');
const blogRoute = require('./routes/blog');

const { checkForAuthCookie } = require('./middlewares/auth');

const app = express();
const PORT = 8000;

mongoose.connect('mongodb+srv://bharat12jeevjee_db_user:nPBhci4huWpE2kzy@cluster0.onoefak.mongodb.net/').then(e => console.log('MongoDB Connected'));

app.set("view engine", "ejs");
app.set("views" , path.resolve('./views'));

app.use(express.urlencoded({extended: false}));
app.use(cookieparsar());
app.use(checkForAuthCookie("token"));
app.use(express.static(path.resolve('./public')));
app.use(methodOverride("_method"));

app.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;  // Current page (default 1)
    const limit = 12;  // Blogs per page
    const skip = (page - 1) * limit;

    const blogs = await Blog.find({})
      .sort({ createdAt: -1 }) // Show latest first
      .skip(skip)
      .limit(limit);

    const totalBlogs = await Blog.countDocuments();
    const totalPages = Math.ceil(totalBlogs / limit);

    res.render("home", {
      user: req.user,
      blogs,
      currentPage: page,
      totalPages,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});


app.use("/user",userRoute);
app.use("/blog",blogRoute);

app.listen(PORT,()=> console.log(`Server is stared at Port : ${PORT}`));