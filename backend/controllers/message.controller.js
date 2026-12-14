import Application from "../models/applications.model.js";
import Message from "../models/message.model.js";
import { createNotification } from "./notification.controller.js";

const findAllowedApplication = async (applicationId, user) => {
  const query = { _id: applicationId };

  if (user.role === "employer") {
    query.employer = user._id;
  } else if (user.role === "jobseeker") {
    query.applicant = user._id;
  } else {
    return null;
  }

  return Application.findOne(query)
    .populate("applicant", "fullname email")
    .populate("employer", "fullname email")
    .populate("job", "jobTitle");
};

export const getMessages = async (req, res) => {
  try {
    const application = await findAllowedApplication(req.params.applicationId, req.user);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "This conversation is not available"
      });
    }

    const messages = await Message.find({ application: application._id })
      .populate("sender", "fullname role")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      application,
      messages
    });
  } catch (error) {
    console.error("Fetch messages failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load messages"
    });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const content = String(req.body.content || "").trim();

    if (!content) {
      return res.status(400).json({
        success: false,
        message: "Message text is required"
      });
    }

    if (content.length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Message must be 3000 characters or fewer"
      });
    }

    const application = await findAllowedApplication(req.params.applicationId, req.user);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "This conversation is not available"
      });
    }

    const recipient =
      req.user.role === "employer"
        ? application.applicant._id
        : application.employer._id;

    const message = await Message.create({
      application: application._id,
      job: application.job._id,
      sender: req.user._id,
      recipient,
      content
    });

    await message.populate("sender", "fullname role");

    try {
      const recipientLink =
        req.user.role === "employer"
          ? `/job-seeker/messages/${application._id}`
          : `/employer/messages/${application._id}`;

      await createNotification({
        recipient,
        type: "new_message",
        title: "New message",
        message: `${req.user.fullname} sent you a message about ${application.job?.jobTitle || "an application"}.`,
        link: recipientLink
      });
    } catch (notificationError) {
      console.error("Message notification failed:", notificationError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Message sent",
      data: message
    });
  } catch (error) {
    console.error("Send message failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not send the message"
    });
  }
};
