module.exports = (db, Sequelize) => {
  const Order = db.define(
    "Order",
    {
      orderNumber: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      orderSequence: {
        type: Sequelize.INTEGER,
      },
      items: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      finalTaxes: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      subtotal: {
        type: Sequelize.DOUBLE,
        allowNull: false,
      },
      tax: {
        type: Sequelize.DOUBLE,
        defaultValue: 0,
      },
      total: {
        type: Sequelize.DOUBLE,
        allowNull: false,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      waiter: {
        type: Sequelize.INTEGER
      },
      orderType: {
        type: Sequelize.ENUM(
          "DINE-IN",
          "TAKE-AWAY",
          "AC",
          "LINE",
          "PARCEL",
          "HD",
          "SWIGGY"
        ),
        allowNull: false,
      },
      orderStatus: {
        type: Sequelize.ENUM("COMPLETED", "WAITLIST"),
        allowNull: false,
      },
      tableNo: {
        type: Sequelize.INTEGER,
      },
      operator: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      locationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      isDiscountApplied: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      discountAmount: {
        type: Sequelize.DOUBLE,
        defaultValue: 0,
      },
      tipAmount: {
        type: Sequelize.DOUBLE,
        defaultValue: 0,
      },
      createdAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
      updatedAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
    },
    {
      tableName: "orders",
      underscored: true,
      schema: "pos",
      hooks: {
        beforeCreate: async (order, options) => {
          const date = new Date();
          const dateStr = `${date.getFullYear()}${String(
            date.getMonth() + 1
          ).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;

          const lastOrder = await Order.findOne({
            where: {
              locationId: order.locationId,
              isDeleted: false,
              orderNumber: { [Op.iLike]: `ORD-${dateStr}-%` },
            },
            order: [["orderSequence", "DESC"]],
          });

          let sequenceNumber = 1;
          if (lastOrder) {
            sequenceNumber = (lastOrder.orderSequence || 0) + 1;
          }

          order.orderSequence = sequenceNumber;
          order.orderNumber = `ORD-${dateStr}-${String(sequenceNumber).padStart(
            4,
            "0"
          )}`;
        },
        beforeUpdate: (order) => {
          order.updatedAt = new Date();
        },
      },
    }
  );

  // 🔗 Associations
  Order.association = (models) => {
    Order.belongsTo(models.users, {
      as: "operatorUser",
      foreignKey: "operator",
    });
    Order.belongsTo(models.Location, {
    foreignKey: "locationId",
    as: "location",
  });
    Order.belongsTo(models.Table, {
      as: "table",
      foreignKey: "tableNo",
    });
    Order.belongsTo(models.Waiter, {
      as: "waiterUser",
      foreignKey: "waiter",
    });
  };

  return Order;
};
