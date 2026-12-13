import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Job from "../models/job.model.js";
import crypto from "crypto";
import {
  sendPasswordResetEmail,
  sendVerificationEmail
} from "../services/mail.service.js";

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
      "+password",
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid Credentials",
      });
    }

    //check password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid Credentials",
      });
    }

    if (user.isEmailVerified === false) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email address before logging in",
        requiresEmailVerification: true
      });
    }

    //create token
    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "2d",
      },
    );

    //create a cookie
    res.cookie("sBridge", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
      maxAge: 2 * 24 * 60 * 60 * 1000,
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
        role: user.role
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
    res.clearCookie("sBridge", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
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
        console.error("Resend verification email failed:", mailError.message);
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
export const jobDetails = async(req, res)=>{
  try{
   const jobDetails = await Job.findById(req.params.id);
    //console.log(jobDetails);

    if(!jobDetails){
      return res.status(404).json({
        success: false,
        message: "Job does not exist"
      });
    }

    return res.status(200).json({
      success: true,
      jobDetails
    });
  }
  catch(error){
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

