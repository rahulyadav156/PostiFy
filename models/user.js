const mongoose = require("mongoose");

const userSchema = mongoose.Schema({
  username: String,
  name: String,
  email: String,
  password: String,
  age: Number,
  profilepic: {
    type: String,
   default: "https://t3.ftcdn.net/jpg/06/33/54/78/360_F_633547842_AugYzexTpMJ9z1YcpTKUBoqBF0CUCk10.jpg"
  },
  posts: [
    { type: mongoose.Schema.Types.ObjectId, ref: "Post" }
  ]
});

module.exports = mongoose.model("User", userSchema);
