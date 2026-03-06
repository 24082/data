const Users = require('./models').users;
const bcrypt = require('bcryptjs');
const router = require('express').Router({mergeParams: true});
require('dotenv').config();

const seeder = async (req, res) => {
    try{
        const user = await Users.findAndCountAll();
        if(user?.count == 0){
            console.log("..", process?.env?.PASSWORD);
            const password = await bcrypt.hash('Admin@12345', 10);
            const result = await Users.create({
                name: process.env.FIRST_NAME,
                password: password,
                email: process?.env?.EMAIL,
                active: true
            });
            return res.status(201).json({result});
        }else{
            return res.status(201).json({user});
        }
    }catch(err){
        return res.status(500).json({message: err?.message});
    };
};

router.post('', seeder);

module.exports = {router};


//seeder only run

// require("dotenv").config();

// const { userssalary: users, sequelize } = require("./models");
// const bcrypt = require("bcryptjs");

// (async function runSeeder() {
//   try {
//     console.log("🚀 Seeder started");

//     // Ensure DB connection
//     await sequelize.authenticate();
//     console.log("✅ Database connected");

//     const user = await users.findAndCountAll();
//     console.log("👤 Existing users:", user.count);

//     if (user.count === 0) {
//       const password = await bcrypt.hash("Admin@12345", 10);

//       const result = await users.create({
//         name: process.env.FIRST_NAME,
//         email: process.env.EMAIL,
//         password,
//         active: true,
//         role_id: 1,
//         createdBy: 1,
//       });

//       console.log("🎉 Admin user created:", result.toJSON());
//     } else {
//       console.log("⚠️ Users already exist, skipping seed");
//     }

//     process.exit(0);
//   } catch (err) {
//     console.error("❌ Seeder failed:", err);
//     process.exit(1);
//   }
// })();