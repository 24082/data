const cloudinary = require('cloudinary').v2;
require('dotenv').config();

// CONFIG = {};

// CONFIG.JWT_SECRETKEY = process.env.JWT_SECRETKEY || 'sentinix';
// CONFIG.DATABASE_URL = process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/postgres';



CONFIG = {
  db_name: process.env.DB_NAME,
  db_user: process.env.DB_USER,
  db_password: process.env.DB_PASSWORD,
  db_host: process.env.DB_HOST,
  db_dialect: process.env.DB_DIALECT,
  db_port: process.env.DB_PORT,
  JWT_SECRETKEY: process.env.JWT_SECRETKEY || 'sentinix',
  database_url: process.env.DATABASE_URL ,
};

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
module.exports = cloudinary;