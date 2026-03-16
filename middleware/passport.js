const JwtStrategy = require('passport-jwt').Strategy;
const ExtractJwt = require('passport-jwt').ExtractJwt;
require('../config/config');
require('dotenv').config();
const Users = require('../models').users;

module.exports = function (passport) {
    var opts = {};
    opts.jwtFromRequest = ExtractJwt.fromAuthHeaderAsBearerToken();
    opts.secretOrKey = process.env.JWT_SECRETKEY||'project';
    opts.passReqToCallback = true;
    passport.use(
        new JwtStrategy(opts, async function (req, jwt_payload, done) {
            if (jwt_payload?.id) {
                try {
                    const user = await Users.findOne({
                        where: {
                            id: jwt_payload?.id,
                            isDeleted: false,
                            active: true
                        }
                    });
                    if (user) return done(null, jwt_payload);
                    else {
                        return done(null, false);
                    }
                } catch (err) {
                    return done(null, false);
                }
            }
        }))
};