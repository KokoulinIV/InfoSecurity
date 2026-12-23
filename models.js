const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.sqlite',
  logging: false
});

const Department = sequelize.define('Department', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false, unique: true }
});

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: { isEmail: true }
  },
  role: { type: DataTypes.STRING, allowNull: true },
  password: { type: Sequelize.STRING, allowNull: false },
  login: { type: Sequelize.STRING, allowNull: false }
});

const Campaign = sequelize.define('Campaign', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  subject: { type: DataTypes.STRING, allowNull: false },
  message: { type: DataTypes.TEXT, allowNull: false },
  recipientsCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  sentAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

const ClickTrack = sequelize.define('ClickTrack', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  campaignId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  linkUrl: { type: DataTypes.TEXT, allowNull: false },
  clickedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  ipAddress: { type: DataTypes.STRING },
  userAgent: { type: DataTypes.TEXT }
});

const EmailOpen = sequelize.define('EmailOpen', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  campaignId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  openedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  ipAddress: { type: DataTypes.STRING }
});

const PhishingTemplate = sequelize.define('PhishingTemplate', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  category: { type: DataTypes.ENUM('basic', 'advanced', 'targeted'), defaultValue: 'basic' },
  subject: { type: DataTypes.STRING, allowNull: false },
  htmlContent: { type: DataTypes.TEXT, allowNull: false },
  difficulty: { type: DataTypes.ENUM('low', 'medium', 'high'), defaultValue: 'medium' },
  description: { type: DataTypes.TEXT },
  tags: { type: DataTypes.STRING }
});

const CampaignRecipient = sequelize.define('CampaignRecipient', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  campaignId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  sentAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

const Account = sequelize.define('Account', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  login: { type: DataTypes.STRING, allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.STRING, defaultValue: 'user' } // ← добавить
}, {
  tableName: 'accounts',
  timestamps: true
});

Department.hasMany(User);
User.belongsTo(Department);

Campaign.hasMany(ClickTrack, { foreignKey: 'campaignId' });
Campaign.hasMany(EmailOpen, { foreignKey: 'campaignId' });
Campaign.hasMany(CampaignRecipient, { foreignKey: 'campaignId' });

ClickTrack.belongsTo(User, { foreignKey: 'userId' });
ClickTrack.belongsTo(Campaign, { foreignKey: 'campaignId' });

EmailOpen.belongsTo(User, { foreignKey: 'userId' });
EmailOpen.belongsTo(Campaign, { foreignKey: 'campaignId' });

CampaignRecipient.belongsTo(User, { foreignKey: 'userId' });
CampaignRecipient.belongsTo(Campaign, { foreignKey: 'campaignId' });

User.hasMany(ClickTrack, { foreignKey: 'userId' });
User.hasMany(EmailOpen, { foreignKey: 'userId' });
User.hasMany(CampaignRecipient, { foreignKey: 'userId' });

module.exports = {
  sequelize,
  Department,
  User,
  Campaign,
  ClickTrack,
  EmailOpen,
  PhishingTemplate,
  CampaignRecipient,
  Account
};