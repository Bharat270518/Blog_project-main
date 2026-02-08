const {Router} = require("express");
const multer = require("multer");
const User = require('../models/user');
const Blog = require("../models/blog");
const path = require("path");
const {createTokenForUser } = require("../services/auth")
const router = Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null,path.resolve(`./public/profileImage/`));
  },
  filename: function (req, file, cb) {
    const fileName = `${Date.now()}-${file.originalname}`;
    cb(null,fileName);
  }
})

const upload = multer({ storage: storage })

router.get('/signin',(req,res) =>{
    return res.render("signin");
});

router.get('/signup',(req,res) =>{
    return res.render("signup");
});

router.post('/signin', async (req,res)=>{
    const {email , password} = req.body;
    try{
        const token = await User.matchPasswordAndGenrateToken(email,password);
        return res.cookie("token",token).redirect("/");
    }
    catch(error){
        return res.render("signin",{
            error: "Incorrect Email or Password",
        })
    }
})


router.get("/profile/:id", async (req, res) => {
  try {
    const userId = req.params.id;
    const profileUser = await User.findById(userId);
    if (!profileUser) {
      return res.status(404).send("User not found");
    }

    const blogs = await Blog.find({ createdBy: userId }).sort({ createdAt: -1 });

    // check if current logged-in user == profile owner OR admin
    const isOwner =
      req.user &&
      (req.user._id.toString() === userId.toString() || req.user.role === "ADMIN");

    res.render(isOwner ? "profile" : "author", {
      user: req.user,      // logged-in user (for navbar, jwt decoded)
      author: profileUser, // profile being visited
      blogs,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});



router.post("/profile/:id/update",upload.single('profileImage') ,async (req, res) => {
  const fullname = req.body;
  const updateFields = {};

  let full = req.body?.fullname;       
    if (Array.isArray(full)) full = full[0];
    if (typeof full === "string" && full.trim()) {
      updateFields.fullname = full.trim();
    }

  if (req.file) {
      updateFields.profileImageURL = `/profileImage/${req.file.filename}`;
    }

  try {
    const updatedUser =  await User.findByIdAndUpdate(req.params.id, updateFields, { new: true });

    const newToken = createTokenForUser(updatedUser);

    return res.cookie("token",newToken).redirect(`/user/profile/${req.params.id}`);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error updating profile");
  }
});


router.get('/logout',(req,res)=>{
    res.clearCookie('token').redirect('/');
})

router.post('/signup',async(req,res)=>{
    const { fullname , email , password} = req.body;
    await User.create({
        fullname,
        email,
        password,
    });
    return res.redirect("/");
});

module.exports = router ;