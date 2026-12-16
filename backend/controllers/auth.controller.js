import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Job from "../models/job.model.js";
import crypto from "crypto";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
  sendContactMessageEmail
} from "../services/mail.service.js";
import Session from "../models/session.model.js";
import { generateToken, hashToken, writeAudit } from "../services/security.service.js";
import ScrapedJob from "../models/ScrapedJob.js";

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    //form validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    //check if user exists
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+password +failedLoginAttempts +lockedUntil",
    );

    if (!user) {
      await writeAudit({
        req,
        action: "auth.login",
        result: "failure",
        details: { reason: "unknown_email" }
      });
      return res.status(401).json({
        success: false,
        message: "Invalid Credentials",
      });
    }
    if (user.isSuspended) {
      await writeAudit({
        req,
        actor: user._id,
        action: "auth.login",
        result: "blocked",
        details: { reason: "account_suspended" }
      });
      return res.status(403).json({
        success: false,
        message: "This account has been suspended"
      });
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      await writeAudit({
        req,
        actor: user._id,
        action: "auth.login",
        result: "blocked",
        details: { reason: "account_locked" }
      });
      return res.status(423).json({
        success: false,
        message: "Account temporarily locked. Please try again later."
      });
    }

    //check password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      await writeAudit({
        req,
        actor: user._id,
        action: "auth.login",
        result: "failure",
        details: { reason: "invalid_password" }
      });
      return res.status(401).json({
        success: false,
        message: "Invalid Credentials",
      });
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    await user.save();

    if (user.isEmailVerified === false) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email address before logging in",
        requiresEmailVerification: true
      });
    }

    //create token
    const accessToken = jwt.sign(
      {
        userId: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "15m",
      },
    );
    const refreshToken = generateToken();
    await Session.create({
      user: user._id,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ipAddress: String(req.ip || req.socket?.remoteAddress || "").slice(0, 100),
      userAgent: String(req.get("user-agent") || "").slice(0, 500)
    });
    const production = process.env.NODE_ENV === "production";

    //create a cookie
    res.cookie("sBridge", accessToken, {
      httpOnly: true,
      secure: production,
      sameSite: production ? "none" : "lax",
      path: "/",
      maxAge: 15 * 60 * 1000,
    });
    res.cookie("sBridgeRefresh", refreshToken, {
      httpOnly: true,
      secure: production,
      sameSite: production ? "none" : "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    await writeAudit({
      req,
      actor: user._id,
      action: "auth.login",
      result: "success"
    });

    return res.status(200).json({
      success: true,
      message: `Welcome back ${user.fullname}`,
      user: {
        _id: user._id,
        fullname: user.fullname,
        email: user.email,
        phone: user.phone,
        location: user.location,
        avatar: user.avatar,
        role: user.role,
        aiSubscription: user.aiSubscription
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

export const checkCookie = async (req, res) => {
  try {
    const cookie = req.cookies.sBridge;
    if (cookie) {
      return res.status(200).json({
        message: true
      });
    }
    else {
      return res.status(200).json({
        message: false
      })
    }
  }
  catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
};

export const getUserData = async (req, res) => {
  try {
    const { user } = req;
    //console.log(user);
    return res.status(200).json({
      success: true,
      user
    });
  }
  catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong!"
    });
  }
};

export const logoutUser = async (req, res) => {
  try {
    const refreshToken = req.cookies.sBridgeRefresh;
    if (refreshToken) {
      await Session.updateOne(
        { refreshTokenHash: hashToken(refreshToken) },
        { $set: { revokedAt: new Date() } }
      );
    }
    const production = process.env.NODE_ENV === "production";
    const cookieOptions = {
      httpOnly: true,
      secure: production,
      sameSite: production ? "none" : "lax",
      path: "/",
    };
    res.clearCookie("sBridge", cookieOptions);
    res.clearCookie("sBridgeRefresh", cookieOptions);
    await writeAudit({
      req,
      actor: req.user?._id || null,
      action: "auth.logout",
      result: "success"
    });
    return res.status(200).json({
      success: true,
      message: "You have been Logged Out! "
    })
  }
  catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
};

export const getCsrfToken = async (req, res) => {
  return res.status(200).json({
    success: true,
    csrfToken: req.csrfToken || req.cookies.sBridgeCsrf || null
  });
};

export const refreshSession = async (req, res) => {
  try {
    const refreshToken = req.cookies.sBridgeRefresh;
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Session has expired"
      });
    }

    const session = await Session.findOne({
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: { $gt: new Date() },
      revokedAt: null
    }).populate("user", "role fullname email phone location avatar");

    if (!session?.user) {
      return res.status(401).json({
        success: false,
        message: "Session is invalid"
      });
    }

    const accessToken = jwt.sign(
      { userId: session.user._id, role: session.user.role },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );
    const production = process.env.NODE_ENV === "production";
    res.cookie("sBridge", accessToken, {
      httpOnly: true,
      secure: production,
      sameSite: production ? "none" : "lax",
      path: "/",
      maxAge: 15 * 60 * 1000
    });

    return res.status(200).json({
      success: true,
      user: session.user
    });
  } catch (error) {
    console.error("Refresh session failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not refresh session"
    });
  }
};

export const logoutEverywhere = async (req, res) => {
  try {
    await Session.updateMany(
      { user: req.user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await writeAudit({
      req,
      actor: req.user._id,
      action: "auth.logout_everywhere",
      result: "success"
    });

    const production = process.env.NODE_ENV === "production";
    const cookieOptions = {
      httpOnly: true,
      secure: production,
      sameSite: production ? "none" : "lax",
      path: "/"
    };
    res.clearCookie("sBridge", cookieOptions);
    res.clearCookie("sBridgeRefresh", cookieOptions);

    return res.status(200).json({
      success: true,
      message: "All sessions have been logged out"
    });
  } catch (error) {
    console.error("Logout everywhere failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not revoke sessions"
    });
  }
};

export const changeAvatar = async (req, res) => {
  try {
    const { user } = req;
    const { file } = req;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No image has been selected!"
      });
    }
    user.avatar = file.path;

    await user.save();
    return res.status(201).json({
      success: true,
      message: "Image upload success!"
    });
  }
  catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
};

export const changePassword = async(req, res)=>{
  try {
    const { password, confirmPassword, newPassword } = req.body;

    if(!password || !confirmPassword || !newPassword){
      return res.status(400).json({
        success: false,
        message: "All fields required"
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters"
      });
    }

    const user = await User.findById(req.user._id).select("+password");
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
    await Session.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await writeAudit({
      req,
      actor: user._id,
      action: "auth.password_changed",
      result: "success"
    });

    return res.status(200).json({
      success: true,
      message: "Password changed successfully"
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Could not change your password"
    });
  }
};

export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Verification token is required"
      });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash
    }).select("+emailVerificationTokenHash +emailVerificationExpires");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Verification link is invalid or has expired"
      });
    }

    if (user.isEmailVerified === true) {
      return res.status(200).json({
        success: true,
        message: "Email verified successfully"
      });
    }

    if (!user.emailVerificationExpires ||
      user.emailVerificationExpires <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Verification link is invalid or has expired"
      });
    }

    user.isEmailVerified = true;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email verified successfully"
    });
  } catch (error) {
    console.error("Email verification failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not verify your email"
    });
  }
};

export const resendEmailVerification = async (req, res) => {
  try {
    const normalizedEmail = String(req.body.email || "").toLowerCase().trim();
    if (!normalizedEmail) {
      return res.status(400).json({
        success: false,
        message: "Email address is required"
      });
    }

    const user = await User.findOne({ email: normalizedEmail })
      .select("+emailVerificationTokenHash +emailVerificationExpires");

    if (user && user.isEmailVerified !== true) {
      const token = crypto.randomBytes(32).toString("hex");
      user.emailVerificationTokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
      user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await user.save();

      try {
        await sendVerificationEmail({
          email: user.email,
          fullname: user.fullname,
          token
        });
      } catch (mailError) {
        console.error("Verification email resend failed:", mailError.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: "If an unverified account exists, a verification email has been sent"
    });
  } catch (error) {
    console.error("Resend verification failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not resend verification email"
    });
  }
};

export const sendContactMessage = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = String(req.body.phone || "").trim();
    const message = String(req.body.message || "").trim();

    if (!name || !email || !phone || !message) {
      return res.status(400).json({
        success: false,
        message: "Name, email, phone, and message are required"
      });
    }
    if (name.length > 100 || phone.length > 30 || message.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "One or more contact fields are too long"
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address"
      });
    }

    await sendContactMessageEmail({ name, email, phone, message });

    return res.status(200).json({
      success: true,
      message: "Your message has been sent"
    });
  } catch (error) {
    console.error("Contact message failed:", error.message);
    return res.status(502).json({
      success: false,
      message: "Could not send your message"
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const normalizedEmail = String(req.body.email || "").toLowerCase().trim();
    if (!normalizedEmail) {
      return res.status(400).json({
        success: false,
        message: "Email address is required"
      });
    }

    const user = await User.findOne({ email: normalizedEmail })
      .select("+passwordResetTokenHash +passwordResetExpires");

    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      user.passwordResetTokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
      user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      try {
        await sendPasswordResetEmail({
          email: user.email,
          fullname: user.fullname,
          token
        });
      } catch (mailError) {
        console.error("Password reset email failed:", mailError.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: "If an account exists for that email, a password reset link has been sent"
    });
  } catch (error) {
    console.error("Forgot password failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not process password reset"
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Password and confirmation are required"
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters"
      });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() }
    }).select("+passwordResetTokenHash +passwordResetExpires");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or has expired"
      });
    }

    user.password = await bcrypt.hash(password, 12);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    await Session.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await writeAudit({
      req,
      actor: user._id,
      action: "auth.password_reset",
      result: "success"
    });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully"
    });
  } catch (error) {
    console.error("Reset password failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not reset password"
    });
  }
};

//fetch job details
export const jobDetails = async (req, res) => {
  try {
    // First check employer-posted jobs
    const employerJob = await Job.findById(req.params.id);

    if (employerJob) {
      return res.status(200).json({
        success: true,
        jobDetails: {
          ...employerJob.toObject(),
          jobSource: "employer"
        }
      });
    }

    // If not found, check approved scraped jobs
    const scrapedJob = await ScrapedJob.findOne({
      _id: req.params.id,
      status: "approved"
    });

    if (!scrapedJob) {
      return res.status(404).json({
        success: false,
        message: "Job does not exist"
      });
    }

    return res.status(200).json({
      success: true,
      jobDetails: {
        ...scrapedJob.toObject(),
        jobSource: "scraped",
        requiredSkills: scrapedJob.skills || []
      }
    });

  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
};

//published jobs
export const fetchPublishedJobs = async (req, res) => {
    try {

        const jobs = await Job.find({
            paymentStatus: "paid",
            isPublished: true,
            deadline: { $gt: new Date() }
        })
        .select(
            "jobTitle companyName location employmentType jobDescription jobRequirements experience deadline"
        )
        .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: jobs.length,
            jobs
        });

    } catch (error) {

        return res.status(500).json({
            success: false,
            message: error.message
        });

    }
};
 
