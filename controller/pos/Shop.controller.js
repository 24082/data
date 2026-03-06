// const Shop = require("../models/Shop");

// exports.updateShop = async (req, res) => {
//     try {
//         const shopId = req.params.id;
//         const updateData = req.body;

//         const updatedShop = await Shop.findByIdAndUpdate(
//         shopId,
//         updateData,
//         {
//             new: true,
//             runValidators: true
//         }
//         );

//         if (!updatedShop) {
//         return res.status(404).json({ success: false, message: 'Shop not found' });
//         }

//         res.status(200).json({ success: true, data: updatedShop });
//     } catch (error) {
//         res.status(500).json({ success: false, error: error.message });
//     }
// };


// exports.getShopById = async (req, res) => {
//     try {
//         const { id } = req.params;

//         const shop = await Shop.findById(id);

//         if (!shop) {
//             return res.status(404).json({ success: false, message: "Shop not found" });
//         }

//         res.status(200).json({ success: true, data: shop });
//     } catch (error) {
//         res.status(500).json({ success: false, error: error.message });
//     }
// };

const Shop = require("../../models").Shopsalary;

// exports.updateShop = async (req, res) => {
//     try {
//         const shop = await Shop.findOne();
//         if (!shop) {
//             return res.status(404).json({ success: false, message: 'Shop not found' });
//         }

//         // Merge location fields if present
//         if (req.body.location) {
//             shop.location = {
//                 ...shop.location,
//                 ...req.body.location
//             };
//             delete req.body.location;
//         }

//         if (req.files?.image?.[0]) {
//             shop.image = req.files.image[0].path;
//         }
//         if (req.files?.logo?.[0]) {
//             shop.logo = req.files.logo[0].path;
//         }

//         // Update other fields
//         Object.assign(shop, req.body);

//         await shop.save();

//         res.status(200).json({ success: true, data: shop });
//     } catch (error) {
//         res.status(500).json({ success: false, error: error.message });
//     }
// };

// // Get the first shop found
// exports.getShop = async (req, res) => {
//     try {
//         const shop = await Shop.findOne();
//         if (!shop) {
//             return res.status(404).json({ success: false, message: 'Shop not found' });
//         }
//         res.status(200).json({ success: true, data: shop });
//     } catch (error) {
//         res.status(500).json({ success: false, error: error.message });
//     }
// };

//change mongoose to sequelize
exports.updateShop = async (req, res) => {
    try {
        const shop = await Shop.findOne();
        if (!shop) {
            return res.status(404).json({ success: false, message: 'Shop not found' });
        }

        // Merge location fields if present
        if (req.body.location) {
            shop.location = {
                ...shop.location,
                ...req.body.location
            };
            delete req.body.location;
        }

        if (req.files?.image?.[0]) {
            shop.image = req.files.image[0].path;
        }
        if (req.files?.logo?.[0]) {
            shop.logo = req.files.logo[0].path;
        }

        // Update other fields
        Object.assign(shop, req.body);

        await shop.save();

        res.status(200).json({ success: true, data: shop });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get the first shop found
exports.getShop = async (req, res) => {
    try {
        const shop = await Shop.findOne();
        if (!shop) {
            return res.status(404).json({ success: false, message: 'Shop not found' });
        }
        res.status(200).json({ success: true, data: shop });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};