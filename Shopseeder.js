// const mongoose = require("mongoose");
// const dotenv = require("dotenv");
// const Shop = require("../models/Shop");

// dotenv.config();

// mongoose.connect(process.env.MONGO_URI);

// const createShop = async () => {
//     try {
//         const shopExists = await Shop.findOne({ name: process.env.SHOP_NAME });

//         if (shopExists) {
//             console.log("Shop already exists".yellow);
//         } else {
//             const shop = await Shop.create({
//                 name: process.env.SHOP_NAME,
//                 location: {
//                     address: process.env.SHOP_ADDRESS,
//                     city: process.env.SHOP_CITY,
//                     state: process.env.SHOP_STATE,
//                     zipCode: process.env.SHOP_ZIPCODE,
//                     country: process.env.SHOP_COUNTRY,
//                 },
//                 contactNumber: process.env.SHOP_CONTACTNUMBER,
//                 email: process.env.SHOP_EMAIL,
//                 gstNumber: "",
//                 currencySymbol: process.env.SHOP_CURRENCY,
//             });

//             console.log("✅ Shop created successfully".green);
//         }

//         process.exit();
//     } catch (err) {
//         console.error("Error creating shop:", err.message.red);
//         process.exit(1);
//     }
// };

// createShop();
const { Shop: Shop, sequelize } = require("./models");

require('dotenv').config();

(async function runSeeder() {
  try {
    console.log("🚀 Seeder started");

    // Ensure DB connection
    await sequelize.authenticate();
    console.log("✅ Database connected");

    const user = await Shop.findAndCountAll();
    console.log("👤 Existing shops:", user.count);

    if (user.count === 0) {

      const result = await Shop.create({
        name: process.env.SHOP_NAME,
                address: process.env.SHOP_ADDRESS,
                city: process.env.SHOP_CITY,
                state: process.env.SHOP_STATE,
                zipCode: process.env.SHOP_ZIPCODE,
                country: process.env.SHOP_COUNTRY,
                contactNumber: process.env.SHOP_CONTACTNUMBER,
                email: process.env.SHOP_EMAIL,
                gstNumber: "",
                currencySymbol: process.env.SHOP_CURRENCY,
      });

      console.log("🎉 Admin user created:", result.toJSON());
    } else {
      console.log("⚠️ Users already exist, skipping seed");
    }

    process.exit(0);
  } catch (err) {
    console.error("❌ Seeder failed:", err);
    process.exit(1);
  }
})();
// const createShop = async () => {
//     try {
//         const shopExists = await Shop.findOne({ where: { name: process.env.SHOP_NAME } })

//         if (shopExists) {
//             console.log("Shop already exists".yellow);
//         } else {
//             const shop = await Shop.create({
//                 name: process.env.SHOP_NAME,
//                 address: process.env.SHOP_ADDRESS,
//                 city: process.env.SHOP_CITY,
//                 state: process.env.SHOP_STATE,
//                 zipCode: process.env.SHOP_ZIPCODE,
//                 country: process.env.SHOP_COUNTRY,
//                 contactNumber: process.env.SHOP_CONTACTNUMBER,
//                 email: process.env.SHOP_EMAIL,
//                 gstNumber: "",
//                 currencySymbol: process.env.SHOP_CURRENCY,
//             });

//             console.log("✅ Shop created successfully".green);
//         }

//         process.exit();
//     } catch (err) {
//         console.error("Error creating shop:", err.message.red);
//         process.exit(1);
//     }
// };

// createShop();