const multer = require('multer');
const cloudinary = require('../config/config');
const { CloudinaryStorage } = require('multer-storage-cloudinary');  
const path = require('path');
const fs = require('fs');


 const shopStorage = new CloudinaryStorage({
   cloudinary: cloudinary,
   params: {
      folder: 'POS/Shop_images', 
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
   },
  });
  const companyStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
       folder: 'POS/Company_images', 
       allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    },
  })
  const CategoryStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
       folder: 'POS/Category_images', 
       allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    },
  })
  const ProductStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
       folder: 'POS/Product_images', 
       allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    },
  })
 const uploadCompanyImage = multer({ storage: shopStorage});
  const uploadShopImage = multer({ storage: shopStorage});
  const uploadCategoryImage = multer({ storage: CategoryStorage});
  const uploadProductImage = multer({ storage: ProductStorage});
module.exports = {
  uploadShopImage,
  uploadCompanyImage,
  uploadCategoryImage,
  uploadProductImage
};
