import userModel from "../models/user.model.js";
import bcrypt from "bcryptjs";
import config from "../config/config.js";
import jwt from "jsonwebtoken";
import blacklistTokenModel from "../models/blacklist.model.js";
import tokenBlacklistModel from "../models/blacklist.model.js";

/**
 * @name registerUserController
 * @route POST /api/auth/register
 * @description Register a new user, expects username, email, password in request body
 * @access Public
 */
async function registerUserController(req, res) {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ 
                message: 'PLease provide username, email and password' 
            });
        }

        const isUserExists = await userModel.findOne({
            $or: [     
                { username },
                { email }
            ]
        });

        if (isUserExists) {
            return res.status(400).json({ 
                message: 'User already exists' 
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await userModel.create({ 
            username, 
            email, 
            password: hashedPassword 
        });

        const token = jwt.sign({ 
            id: user._id 
        }, config.JWT_SECRET, 
        { expiresIn: '1d' });

        res.cookie('token', token);
        
        res.status(201).json({
            message: "user registered successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }    
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


/**
 * @name loginUserController
 * @description login a user, expects username, email, password in request body
 * @access Public
 */
async function loginUserController(req, res){
    const {email, password} = req.body

    const user = await userModel.findOne({email})

    if(!user){
        return res.status(400).json({
            message:'invalid Email or Password'
        })
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)
    
    if(!isPasswordValid){
        return res.status(400).json({
            message:'invalid Email or Password'
        })
    }

    const token = jwt.sign({
        id: user._id
    }, config.JWT_SECRET, {
        expiresIn: '1d'
    })

    res.cookie("token", token)

    res.status(200).json({
        message: "Usesr logged in successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })
}

/**
 * @name logoutUserController
 * @description clear token from user cookie and add token to blacklist
 * @access Public
 */
async function logoutUserController(req, res){
    const token = req.cookies.token;

    if(token){
        await tokenBlacklistModel.create({ token });
    }

    res.clearCookie("token")

    res.status(200).json({
        message: "User logged out successfully"
    })
}

/**
 * @name getMeController
 * @description get current logged in user details
 * @access Private
 */
async function getMeController(req, res){
    const user = await userModel.findById(req.user.id).select("-password")

    res.status(200).json({
        message: "User details fetched successfully",
        user:{
            id: user._id,
            username: user.username,
            email: user.email
        }
    })
}


export default {
    registerUserController,
    loginUserController,
    logoutUserController,
    getMeController
};