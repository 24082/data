const JwtStrategy = require('passport-jwt').Strategy;
const ExtractJwt = require('passport-jwt').ExtractJwt;
require('../config/config');
const Users = require('../models').users;
const Company = require("../models/").Company;

module.exports = function (passport) {
    var opts = {};
    opts.jwtFromRequest = ExtractJwt.fromAuthHeaderAsBearerToken();
    opts.secretOrKey = CONFIG.JWT_SECRETKEY;
    opts.passReqToCallback = true;
    
    // Use a NAMED strategy
    passport.use('pos-jwt', 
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
                    const role_id = jwt_payload?.role_id;
                    if (role_id !== 1){
                        const company_id = jwt_payload?.company_id;
                        
                        const company = await Company.findOne({
                            where: {
                                id: company_id,
                                isDeleted: false,
                                isActive: true
                            }
                        })
                        if (user && company) return done(null, jwt_payload);
                        else {
                            return done(null, false);
                        }
                    } else {
                        if (user) return done(null, jwt_payload);
                        else {
                            return done(null, false);
                        }
                    }
                } catch (err) {
                    return done(null, false);
                }
            }
        })
    );
};