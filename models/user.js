const { error } = require("console");
const {createHmac , randomBytes} = require("crypto");
const { Schema , model } = require("mongoose");
const { createTokenForUser } = require("../services/auth");

const userSchema = new Schema({
    fullname : {
        type : String,
        required: true,
    },
    email : {
        type : String,
        required: true,
        unique: true,
    },
    salt:{
        type : String,
    },
    password:{
        type : String,
        required: true,
    },
    profileImageURL:{
        type: String,
        default: '/default.png',
    },
    role:{
        type: String,
        enum: ["USER","ADMIN"],
        default: "USER",
    }
},{timestamps: true});

userSchema.pre("save" , function (next){
    const user = this;

    if(!user.isModified("password")) return;

    const salt = randomBytes(16).toString();
    const hassedPassword = createHmac("sha256" , salt)
        .update(user.password)
        .digest("hex");
    
    this.salt = salt;
    this.password = hassedPassword;

    next();
})

userSchema.static("matchPasswordAndGenrateToken",async function(email,password){
    const user = await this.findOne({email});
    if(!user) throw new Error("User not found!");

    const salt = user.salt;
    const hasedPassword = user.password;

    const userProvidedHash = createHmac("sha256" , salt)
        .update(password)
        .digest("hex");
    
    if(hasedPassword !== userProvidedHash) throw new Error("Incorrect Password");

    const token = createTokenForUser(user);
    return token;
})

const User = model('user', userSchema);

module.exports = User;