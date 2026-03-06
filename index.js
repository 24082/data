const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const models = require('./models');
const passport = require('passport');
const path = require('path');

require('dotenv').config();

// Initialize BOTH strategies on the SAME passport instance
require('./middleware/passport')(passport);


// Import routes

const loginRoute = require('./routes/pos/Login').router;
const paymentmodeSettings = require('./routes/pos/paymentmode.Routes');
const ShopRouter = require("./routes/pos/Shop.routes");
const dashboard = require('./routes/pos/Dashboard.routes');
const RolesRouter = require("./routes/pos/Roles.routes");
const UserManagementRouter = require("./routes/pos/userManagement.routes");
const CompanyRouter = require("./routes/pos/Company.routes");
const LocationsRouter = require("./routes/pos/Location.routes");
const categoryRoutes = require('./routes/pos/Category.routes'); // Category
const productRoutes = require('./routes/pos/Product.routes'); // Product
const addonsRoutes = require('./routes/pos/Addons.routes'); //Addons
const orderRoutes = require('./routes/pos/Order.routes');
const shopRoutes = require('./routes/pos/Shop.routes');
const dashboardRoutes = require('./routes/pos/Dashboard.routes');
const tableRoutes = require('./routes/pos/Table.routes'); // Table
const waiterRoutes = require('./routes/pos/Waiter.routes'); // Waiter
const supplierRoutes = require('./routes/pos/Supplier.routes'); // Supplier
const stockRoutes = require('./routes/pos/Stock.routes'); // Stock
const supplierpaymentRoutes = require('./routes/pos/SupplierPayment.routes'); //Supplier Payment
const expensesRoutes = require('./routes/pos/Expenses.routes');//Expenses
const expensescategoryRoutes = require('./routes/pos/ExpensesCategory.routes');//ExpensesCategory
const taxandchargeRoutes = require('./routes/pos/TaxAndCharge.routes');
const seatmanagementRoutes = require('./routes/pos/Seat.routes');
const unitManagementRoutes = require('./routes/pos/UnitManagement.routes');




const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use(passport.initialize());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const PORT = process.env.PORT || 5000;

models.sequelize.authenticate().then(async () => {
  console.log('connected to database...!');
  await models.schemaCreate();
  console.log('schemas created successfully...!');
  models.sequelize.sync({ force: false })
    .then(() => {
      console.log('Sequelize models synced successfully!');
    }).catch((err) => {
      console.log('Error syncing Sequelize models:', err);
    });
}).catch((err) => {
  console.log('unable to connect to database...!', err);
});


// Salary routes
app.use("/v1", loginRoute);
app.use('/api/shops', ShopRouter);
app.use('/api/paymentmode_settings', paymentmodeSettings.router);
app.use("/api/dashboard", dashboard);
app.use("/api/roles", RolesRouter);
app.use("/api/usermanagement", UserManagementRouter);
app.use("/api/company", CompanyRouter);
app.use("/api/location", LocationsRouter);
app.use("/api/categories", categoryRoutes);
app.use("/api/generate-order", orderRoutes);
app.use("/api/shops", shopRoutes);
app.use("/api/products", productRoutes);
app.use("/api/addons", addonsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/tax", taxandchargeRoutes);
app.use("/api/tables", tableRoutes);
app.use("/api/waiter", waiterRoutes);
app.use("/api/supplier", supplierRoutes);
app.use("/api/stock", stockRoutes);
app.use("/api/Supplierpayment", supplierpaymentRoutes);
app.use("/api/expenses", expensesRoutes);
app.use("/api/expensescategory", expensescategoryRoutes);
app.use("/api/discounts", require('./routes/pos/Discounts.routes').router);
app.use("/api/inventory", require('./routes/pos/inventory/index').router);
app.use("/api/seatmanagement", seatmanagementRoutes);
app.use("/api/unitmanagement", unitManagementRoutes);




app.use((err, req, res, next) => {
  console.error("Global error handler:", err);
  res.status(500).json({ message: err.message || "Unknown error", error: err });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});