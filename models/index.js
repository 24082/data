"use strict";
var fs = require("fs");
var path = require("path");
var Sequelize = require("sequelize");
var basename = path.basename(__filename);
var db = {};
require('../config/constant');
require('dotenv').config();
require('../config/config');
// console.log("Loaded DB URL:", process.env.DATABASE_URL); // <== Add this line

// let sequelize = new Sequelize(
//   process.env.DATABASE_URL,
//   {

//     logging: false,
//     define: {
//       timestamps: false,
//       underscored: true,
//     },
//     dialectOptions: { 
//       useUTC: true,
//       ssl: false
//     }
//   }
// );

let sequelize = new Sequelize(
  CONFIG.db_name,
  CONFIG.db_user,
  CONFIG.db_password,
  {
    host: CONFIG.db_host,
    port: CONFIG.db_port,
    dialect: CONFIG.db_dialect,
    logging: false,
    define: {
      timestamps: false,
      underscored: true,
    },
    dialectOptions: {
      useUTC: true,
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    },
  }
);

const schemaCreate = async function () {
  var schemas = await sequelize.showAllSchemas().then(
    (s) => {
      CONSTANT.SCHEMAS.forEach((item) => {
        if (s.indexOf(item) < 0) {
          sequelize.createSchema(item).then((res) => { });
        }
      });
    },
    (err) => {
      console.log("in err", err);
    }
  );
  return schemas;
}

CONSTANT.SCHEMAS.forEach((item) => {
  fs.readdirSync(__dirname + "/" + item).filter((file) => {
    return (
      file.indexOf(".") !== 0 &&
      file !== basename &&
      file.slice(-3) === ".js"
    );
  })
    .forEach((file) => {
      var model = require(path.join(__dirname + "/" + item, file))(
        sequelize,
        Sequelize.DataTypes
      );
      db[file.slice(0, -3)] = model;
    });
  // After readdirSync
  console.log('Files in', __dirname + "/" + item, ':', fs.readdirSync(__dirname + "/" + item));
});

Object.keys(db).forEach((modelName) => {
  if (db[modelName].association) {
  db[modelName].association(db);
}
});

db.schemaCreate = schemaCreate;
db.sequelize = sequelize;
db.Sequelize = Sequelize;

console.log('Loaded models:', Object.keys(db));

module.exports = db;