module.exports = (db, Sequelize) => {
  let Dailyclosing = db.define(
    'Dailyclosing',
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      Date: {
        type: Sequelize.DATE,
        allowNull: false
      },
      UpiAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      EnteredUpiAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      CardAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      EnteredCardAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      HdAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      EnteredHdAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      TotalSalesAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      TotalExpensesAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      totalcashAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      overallExpensesAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      expectedCashAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      CashInhandAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      EnteredCashInhandAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      DifferenceAmount: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      LocationId: {
        type: Sequelize.INTEGER,
        allowNull: false
      },    
      createdAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      },
      updatedAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      company_id: {
        type: Sequelize.INTEGER,
        // allowNull: false
      }
    },
    {
      tableName: 'Dailyclosing',
      underscored: true,
      schema: 'pos', 
    }
  );


  return Dailyclosing;
};

