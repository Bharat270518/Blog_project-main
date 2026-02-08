const {Router} = require("express");
const multer = require("multer");
const path = require("path");

const Blog = require("../models/blog");
const Comment = require("../models/comment");

const router = Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null,path.resolve(`./public/uploads/`));
  },
  filename: function (req, file, cb) {
    const fileName = `${Date.now()}-${file.originalname}`;
    cb(null,fileName);
  }
})

const upload = multer({ storage: storage })

router.get("/add-new",(req,res)=>{
    return res.render("addblog",{
        user: req.user,
    });
})

router.get('/:id',async(req,res)=>{
  const blog = await Blog.findById(req.params.id).populate("createdBy");
  const comment = await Comment.find({blogId: req.params.id}).populate("createdBy");
  return res.render('blog',{
    user: req.user,
    blog,
    comment,
  })
})

router.get("/:id/edit", async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    res.render("editBlog", { blog });
  } catch (err) {
    res.status(500).send("Error loading edit form");
  }
});

router.post("/:id/update", async (req, res) => {
  try {
    const { title, content } = req.body;
    await Blog.findByIdAndUpdate(req.params.id, { title, content }, { new: true });
    res.redirect(`/user/profile/${req.user._id}`);
  } catch (err) {
    res.status(500).send("Error updating blog");
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await Blog.findByIdAndDelete(req.params.id);
    res.redirect(`/user/profile/${req.user._id}`);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error deleting blog");
  }
});

router.post('/comment/:blogId' , async(req,res)=>{
   await Comment.create({
    content: req.body.content,
    blogId: req.params.blogId,
    createdBy: req.user._id,
  });
  return res.redirect(`/blog/${req.params.blogId}`);
})

// UPDATE comment
router.put("/comment/:commentId/edit", async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);

    if (!comment) return res.status(404).send("Comment not found");

    // check ownership
    if (comment.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).send("Not authorized");
    }

    comment.content = req.body.content;
    await comment.save();

    return res.redirect(`/blog/${comment.blogId}`);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});


// DELETE comment
router.post("/comment/:commentId/delete", async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);

    if (!comment) return res.status(404).send("Comment not found");

    // check ownership OR admin
    if (
      comment.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).send("Not authorized");
    }

    await Comment.findByIdAndDelete(req.params.commentId);

    return res.redirect(`/blog/${comment.blogId}`);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});


router.post('/', upload.single('coverImage') , async(req,res)=>{
    const {title , body} = req.body;
    const blog = await Blog.create({
      body,
      title,
      createdBy : req.user._id,
      coverImageURL: `/uploads/${req.file.filename}`,
    })
    return res.redirect(`/blog/${blog._id}`); 
})

module.exports = router ;