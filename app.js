const express = require("express");
const app = express();
const bcrypt = require("bcrypt");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config(); // <-- for .env support

const User = require("./models/user");
const Post = require("./models/post");
const upload = require("./config/multerconfig");

// ---------------- Connect MongoDB ----------------
mongoose.connect("mongodb://127.0.0.1:27017/newera", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log("✅ MongoDB connected"))
.catch((err) => console.error("❌ MongoDB connection error:", err));

// ---------------- Middlewares ----------------
app.set("view engine", "ejs");
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// ---------------- Routes ----------------
app.get("/profile/upload", isLoggedIn, (req, res) => {
  res.render("profileupload");
});

app.post("/upload", isLoggedIn, upload.single("image"), async (req, res) => {
  let user = await User.findOne({ email: req.user.email });
  user.profilepic = req.file.filename;
  await user.save();
  res.redirect("/profile");
});

// -------- Register --------
app.get("/", (req, res) => res.render("register"));

app.post("/register", async (req, res) => {
  let { username, name, email, password, age } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) return res.status(400).send("Account already exists");

  bcrypt.genSalt(10, function (err, salt) {
    bcrypt.hash(password, salt, async function (err, hash) {
      const newUser = await User.create({
        username,
        name,
        email,
        password: hash,
        age,
      });

      const token = jwt.sign(
        { email: newUser.email, userid: newUser._id },
        process.env.JWT_SECRET || "secret"
      );

      res.cookie("authToken", token);
      res.redirect("/login");
    });
  });
});

// -------- Login --------
app.get("/login", (req, res) => res.render("login"));

app.post("/login", async (req, res) => {
  let { email, password } = req.body;
  const foundUser = await User.findOne({ email });
  if (!foundUser) return res.status(400).send("No account with this email");

  bcrypt.compare(password, foundUser.password, (err, isMatch) => {
    if (isMatch) {
      const token = jwt.sign(
        { email: foundUser.email, userid: foundUser._id },
        process.env.JWT_SECRET || "secret"
      );
      res.cookie("authToken", token);
      return res.redirect("/profile");
    } else {
      return res.status(401).send("Invalid credentials");
    }
  });
});

// -------- Profile --------
app.get("/profile", isLoggedIn, async (req, res) => {
  const loggedInUser = await User.findOne({ email: req.user.email }).populate("posts");
  res.render("profile", { user: loggedInUser });
});

// -------- Create Post --------
app.post("/create-post", isLoggedIn, async (req, res) => {
  const loggedInUser = await User.findOne({ email: req.user.email });

  const newPost = await Post.create({
    user: loggedInUser._id,
    content: req.body.content,
  });

  loggedInUser.posts.push(newPost._id);
  await loggedInUser.save();

  res.redirect("/profile");
});

// -------- Like / Unlike --------
app.get("/like/:id", isLoggedIn, async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id });
  if (!post) return res.send("Post not found");

  const userId = req.user.userid;

  if (post.likes.indexOf(userId) === -1) post.likes.push(userId);
  else post.likes.splice(post.likes.indexOf(userId), 1);

  await post.save();
  res.redirect("/profile");
});

// -------- Edit Post --------
app.get("/edit/:id", isLoggedIn, async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id });
  res.render("edit", { post });
});

app.post("/update/:id", isLoggedIn, async (req, res) => {
  await Post.findOneAndUpdate({ _id: req.params.id }, { content: req.body.content });
  res.redirect("/profile");
});

// -------- Logout --------
app.get("/logout", (req, res) => {
  res.cookie("authToken", "");
  res.redirect("/login");
});

// ---------------- Middleware ----------------
function isLoggedIn(req, res, next) {
  const token = req.cookies.authToken;
  if (!token) return res.redirect("/login");

  jwt.verify(token, process.env.JWT_SECRET || "secret", (err, data) => {
    if (err) return res.redirect("/login");
    req.user = data;
    next();
  });
}

// ---------------- Start Server ----------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
