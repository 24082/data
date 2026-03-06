module.exports=(db,Sequelize)=>{
    let RollMaster = db.define(
        'roll_master',
        {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            isDeleted: {
                type: Sequelize.BOOLEAN,
                defaultValue: false
            },
            createdAt: {
                type: Sequelize.DATE,
                defaultValue: Sequelize.NOW
            },
            modifiedAt: {
                type: Sequelize.DATE,
                defaultValue: Sequelize.NOW
            },
            user_id: {
                type: Sequelize.INTEGER,
                allowNull: false
            },
            company_id: {
                type: Sequelize.INTEGER,
                // allowNull: true
            }
        },
        {
            tableName: 'roll_master',
            underscored: true,
            schema: 'pos',
        }
    );

    return RollMaster;

}