import Notification from "../models/notification.model.js";

export const createNotification = async ({
  recipient,
  type,
  title,
  message,
  link = ""
}) => {
  if (!recipient) return null;

  return Notification.create({
    recipient,
    type,
    title,
    message,
    link
  });
};

export const getMyNotifications = async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id })
        .sort({ createdAt: -1 })
        .limit(limit),
      Notification.countDocuments({ recipient: req.user._id, isRead: false })
    ]);

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount
    });
  } catch (error) {
    console.error("Fetch notifications failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load notifications"
    });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { $set: { isRead: true, readAt: new Date() } },
      { returnDocument: "after" }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    return res.status(200).json({
      success: true,
      notification
    });
  } catch (error) {
    console.error("Mark notification read failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update notification"
    });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    return res.status(200).json({
      success: true,
      unreadCount: 0
    });
  } catch (error) {
    console.error("Mark all notifications read failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update notifications"
    });
  }
};
