import jwt from 'jsonwebtoken'
import config from '../config/config.js'
import tokenBlacklistModel from '../models/blacklist.model.js'

async function authUser(req, res, next) {
    const token = req.cookies.token
    
    if (!token) {
        return res.status(401).json({ 
            message: 'Token not provided' 
        })
    }

    const isTokenBlacklisted = await tokenBlacklistModel.findOne({ token })

    if (isTokenBlacklisted) {
        return res.status(401).json({ 
            message: 'Token is Invalid' 
        })
    }

    try {
        const decoded = jwt.verify(token, config.JWT_SECRET)
        req.user = decoded
        next()
    } catch (error) {
        return res.status(401).json({ 
            message: 'Invalid Token' 
        })
    }
}

export default {authUser}