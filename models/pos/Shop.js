// const mongoose = require("mongoose");

// const ShopSchema = new mongoose.Schema({
//     name: {
//         type: String,
//         required: [true, "Please add a shop name"],
//         unique: true,
//         trim: true,
//         maxlength: [50, "Name can not be more than 50 characters"],
//     },
//     location: {
//         address: {
//             type: String,
//             // required: [true, "Please add an address"],
//         },
//         city: {
//             type: String,
//             // required: [true, "Please add a city"],
//         },
//         state: {
//             type: String,
//             // required: [true, "Please add a state"],
//         },
//         zipCode: {
//             type: String,
//             // required: [true, "Please add a zip code"],
//         },
//         country: {
//             type: String,
//             // required: [true, "Please add a country"],
//         },
//     },
//     contactNumber: {
//         type: String,
//         // required: [true, "Please add a contact number"],
//     },
//     email: {
//         type: String,
//         match: [
//             /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
//             "Please add a valid email",
//         ],
//     },
//     gstNumber: {
//         type: String,
//         // required: [true, "Please enter a gst number"],
//     },
//     currencySymbol: {
//         type: String,
//         // required: [true, "Please enter a currency symbol"]
//     },
//     printType: {
//         type: String,
//         enum: ["thermal", "imin"],
//         default: "thermal",
//     },
//     tipEnabled: {
//         type: Boolean,
//         default: false
//     },
//     image: {
//         type: String,
//     },
//     logo: {
//         type: String,
//     },
//     stockMaintenance: {
//         type: Boolean,
//         default: false,
//     },
//     createdAt: {
//         type: Date,
//         default: Date.now,
//     },
// });

// module.exports = mongoose.model("Shop", ShopSchema);
// models/shop.js
module.exports = (db, Sequelize) => {
  const Shop = db.define(
    'Shop',
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
      },
      address: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      city: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      state: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      zipCode: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      country: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      contactNumber: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      email: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      gstNumber: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      currencySymbol: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      printType: {
        type: Sequelize.ENUM('thermal', 'imin'),
        defaultValue: 'thermal',
      },
      tipEnabled: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      image: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      logo: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      stockMaintenance: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      createdAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
      modifiedAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
    },
    {
      tableName: 'shops',
      underscored: true,
      schema: 'pos',
    }
  );

  return Shop;
};
