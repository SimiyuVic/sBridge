import nodemailer from "nodemailer";

const getTransport = () => {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = String(process.env.SMTP_PASS || "").replace(/\s+/g, "");

  if (!user || !pass) {
    throw new Error("SMTP_USER and SMTP_PASS environment variables are missing");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass
    }
  });
};

const sendMail = async ({ to, subject, html }) => {
  const transport = getTransport();

  await transport.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    html
  });
};

export const sendVerificationEmail = async ({ email, fullname, token }) => {
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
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

export const sendPasswordResetEmail = async ({ email, fullname, token }) => {
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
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
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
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
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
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
