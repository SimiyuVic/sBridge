
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// Check whether Brevo API credentials are valid
export const testBrevoConnection = async () => {
  const apiKey = process.env.BREVO_API_KEY?.trim();

  if (!apiKey) {
    console.error("BREVO_API_KEY is missing from environment variables");
    return false;
  }

  try {
    const response = await fetch("https://api.brevo.com/v3/account", {
      method: "GET",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json"
      }
    });

    const data = await response.json();

    console.log("Brevo connection status:", response.status);

    if (!response.ok) {
      console.error("Brevo authentication failed:", data);
      return false;
    }

    console.log("Brevo authentication successful");
    console.log("Brevo account:", data.email);

    return true;

  } catch (error) {
    console.error("Brevo connection error:", error.message);
    return false;
  }
};

const parseSender = (from) => {
  if (process.env.BREVO_SENDER_EMAIL) {
    return {
      name: process.env.BREVO_SENDER_NAME || "SkillBridge",
      email: process.env.BREVO_SENDER_EMAIL
    };
  }

  const value = String(
    from || process.env.MAIL_FROM || process.env.SMTP_USER || ""
  ).trim();

  const match = value.match(/^(.+?)\s*<([^<>]+)>$/);

  return match
    ? { name: match[1].trim(), email: match[2].trim() }
    : { name: "SkillBridge", email: value };
};

const sendWithBrevo = async ({ to, from, subject, html }) => {
  const apiKey = process.env.BREVO_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("BREVO_API_KEY is missing");
  }

  const sender = parseSender(from);

  if (!sender.email) {
    throw new Error("BREVO sender email is missing");
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => controller.abort(), 15000);

  let response;

  try {
    response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject,
        htmlContent: html
      }),
      signal: controller.signal
    });

  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Brevo API connection timeout");
    }

    throw error;

  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Brevo API failed (${response.status}): ${details}`);
  }
};

const getFrontendUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

const getTransport = (portOverride) => {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(portOverride || process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = String(process.env.SMTP_PASS || "").replace(/\s+/g, "");
  const connectionTimeout = Number(process.env.SMTP_CONNECTION_TIMEOUT || 15000);

  if (!user || !pass) {
    throw new Error("SMTP_USER and SMTP_PASS environment variables are missing");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: {
      user,
      pass
    },
    connectionTimeout,
    greetingTimeout: connectionTimeout,
    socketTimeout: connectionTimeout
  });
};

const sendMail = async ({ to, subject, html }) => {
  const delivery = {
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    html
  };

  if (process.env.BREVO_API_KEY?.trim()) {
    await sendWithBrevo(delivery);
    return;
  }

  try {
    await getTransport().sendMail(delivery);

  } catch (error) {
    const isConnectionFailure = [
      "ETIMEDOUT",
      "ECONNECTION",
      "ECONNRESET"
    ].includes(error.code);

    const primaryPort = Number(process.env.SMTP_PORT || 587);
    const alternatePort = primaryPort === 465 ? 587 : 465;

    if (!isConnectionFailure) {
      throw error;
    }

    try {
      await getTransport(alternatePort).sendMail(delivery);

    } catch (fallbackError) {
      fallbackError.message =
        `${error.message}; fallback SMTP port ${alternatePort} also failed: ${fallbackError.message}`;

      throw fallbackError;
    }
  }
};

export const sendVerificationEmail = async ({ email, fullname, token }) => {
  const baseUrl = getFrontendUrl();
  const verificationUrl = `${baseUrl}/verify-email/${token}`;

  await sendMail({
    to: email,
    subject: "Verify your SkillBridge email",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Welcome to SkillBridge, ${fullname}</h2>
        <p>Verify your email address to activate your account.</p>
        <p>
          <a href="${verificationUrl}" style="display:inline-block;padding:12px 18px;background:#3368A0;color:#fff;text-decoration:none;border-radius:6px">
            Verify Email
          </a>
        </p>
        <p>This link expires in 24 hours.</p>
      </div>
    `
  });
};

export const sendContactMessageEmail = async ({ name, email, phone, message }) => {
  const supportEmail =
    process.env.CONTACT_SUPPORT_EMAIL ||
    process.env.BREVO_SENDER_EMAIL ||
    process.env.SMTP_USER;

  if (!supportEmail) {
    throw new Error("Support email is not configured");
  }

  await sendMail({
    to: supportEmail,
    subject: `SkillBridge contact message from ${name}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>New SkillBridge contact message</h2>
        <p><strong>Name:</strong> ${String(name).replace(/[<>]/g, "")}</p>
        <p><strong>Email:</strong> ${String(email).replace(/[<>]/g, "")}</p>
        <p><strong>Phone:</strong> ${String(phone).replace(/[<>]/g, "")}</p>
        <p><strong>Message:</strong></p>
        <div style="white-space:pre-line;padding:16px;background:#f4f7fb;border-radius:8px">${String(message).replace(/[<>]/g, "")}</div>
      </div>
    `
  });
};

export const sendPasswordResetEmail = async ({ email, fullname, token }) => {
  const baseUrl = getFrontendUrl();
  const resetUrl = `${baseUrl}/reset-password/${token}`;

  await sendMail({
    to: email,
    subject: "Reset your SkillBridge password",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Password reset</h2>
        <p>Hello ${fullname}, use the link below to set a new password.</p>
        <p>
          <a href="${resetUrl}" style="display:inline-block;padding:12px 18px;background:#3368A0;color:#fff;text-decoration:none;border-radius:6px">
            Reset Password
          </a>
        </p>
        <p>This link expires in 30 minutes. If you did not request it, ignore this email.</p>
      </div>
    `
  });
};

export const sendApplicationReceivedEmail = async ({
  email,
  fullname,
  jobTitle,
  companyName,
  location,
  applicationId
}) => {
  const baseUrl = getFrontendUrl();
  const applicationsUrl = `${baseUrl}/job-seeker/applications`;

  await sendMail({
    to: email,
    subject: `Application received: ${jobTitle}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Application received</h2>
        <p>Hello ${fullname},</p>
        <p>Your application for <strong>${jobTitle}</strong> at <strong>${companyName}</strong> has been submitted successfully.</p>
        <p><strong>Location:</strong> ${location || "Not specified"}</p>
        <p>You can track the application status from your SkillBridge dashboard.</p>
        <p>
          <a href="${applicationsUrl}" style="display:inline-block;padding:12px 18px;background:#3368A0;color:#fff;text-decoration:none;border-radius:6px">
            View My Applications
          </a>
        </p>
        ${applicationId ? `<p style="color:#64748b;font-size:12px">Application reference: ${applicationId}</p>` : ""}
      </div>
    `
  });
};

export const sendApplicationStatusEmail = async ({
  email,
  fullname,
  jobTitle,
  status
}) => {
  const baseUrl = getFrontendUrl();
  const applicationsUrl = `${baseUrl}/job-seeker/applications`;

  await sendMail({
    to: email,
    subject: `Application update: ${jobTitle}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Your application status has changed</h2>
        <p>Hello ${fullname},</p>
        <p>Your application for <strong>${jobTitle}</strong> is now <strong>${status}</strong>.</p>
        <p>
          <a href="${applicationsUrl}" style="display:inline-block;padding:12px 18px;background:#3368A0;color:#fff;text-decoration:none;border-radius:6px">
            View Application
          </a>
        </p>
      </div>
    `
  });
};
