const { Status, StatusView, User, Contact } = require('../models');
const { Op } = require('sequelize');

const createStatus = async (userId, type, content, mediaUrl, thumbnailUrl, backgroundColor, caption) => {
  const status = await Status.create({
    userId,
    type,
    content,
    mediaUrl,
    thumbnailUrl,
    backgroundColor,
    caption,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  return status;
};

const getMyStatuses = async (userId) => {
  const statuses = await Status.findAll({
    where: {
      userId,
      isActive: true,
      expiresAt: { [Op.gt]: new Date() },
    },
    include: [
      {
        model: StatusView,
        include: [{ model: User, as: 'viewer', attributes: ['id', 'name', 'avatar'] }],
      },
    ],
    order: [['createdAt', 'DESC']],
  });

  return statuses;
};

const getContactStatuses = async (userId) => {
  const contacts = await Contact.findAll({
    where: { userId, isBlocked: false },
    attributes: ['contactId'],
  });

  const contactIds = contacts.map(c => c.contactId);

  const statuses = await Status.findAll({
    where: {
      userId: { [Op.in]: contactIds },
      isActive: true,
      expiresAt: { [Op.gt]: new Date() },
    },
    include: [
      { model: User, attributes: ['id', 'name', 'avatar'] },
    ],
    order: [['createdAt', 'DESC']],
  });

  // Group by user
  const grouped = {};
  for (const status of statuses) {
    const uid = status.userId;
    if (!grouped[uid]) {
      grouped[uid] = {
        user: status.User,
        statuses: [],
        hasUnviewed: false,
      };
    }
    grouped[uid].statuses.push(status);
  }

  // Check which are unviewed
  const allStatusIds = statuses.map(s => s.id);
  const viewed = await StatusView.findAll({
    where: {
      statusId: { [Op.in]: allStatusIds },
      viewerId: userId,
    },
    attributes: ['statusId'],
  });
  const viewedSet = new Set(viewed.map(v => v.statusId));

  for (const uid of Object.keys(grouped)) {
    grouped[uid].hasUnviewed = grouped[uid].statuses.some(s => !viewedSet.has(s.id));
  }

  return Object.values(grouped);
};

const viewStatus = async (statusId, viewerId) => {
  const status = await Status.findByPk(statusId);
  if (!status) throw new Error('Status not found');
  if (status.userId === viewerId) return;

  const [view, created] = await StatusView.findOrCreate({
    where: { statusId, viewerId },
    defaults: { statusId, viewerId },
  });

  if (created) {
    await status.increment('viewCount');
  }

  return view;
};

const deleteStatus = async (statusId, userId) => {
  const status = await Status.findOne({ where: { id: statusId, userId } });
  if (!status) throw new Error('Status not found');

  await status.update({ isActive: false });
  return { message: 'Status deleted' };
};

module.exports = {
  createStatus,
  getMyStatuses,
  getContactStatuses,
  viewStatus,
  deleteStatus,
};
