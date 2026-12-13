import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import Application from "../models/applications.model.js";
import crypto from "crypto";
import {
  sendVerificationEmail,
  sendApplicationReceivedEmail
} from "../services/mail.service.js";

export const createJobSeeker = async (req, res) => {
  try {
    const { fullname, email, phone, password } = req.body;
    //validation
    if (!fullname || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "All Fields are required!",
      });
    }
    const normalizedEmail = email.toLowerCase().trim();
    //search for an existing user
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User with email already exists",
      });
    }

    //search for an existing phone number
    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      return res.status(409).json({
        success: false,
        message: "Phone number taken",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password has to be atleast 8 characters",
      });
    }
    //hash the password
    const hashedPassword = await bcrypt.hash(password, 12);

    //save the user
    const newJobSeeker = new User({
      fullname,
      email: normalizedEmail,
      phone,
      password: hashedPassword,
      role: "jobseeker",
    });

    const verificationToken = crypto.randomBytes(32).toString("hex");
    newJobSeeker.emailVerificationTokenHash = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");
    newJobSeeker.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    newJobSeeker.isEmailVerified = false;

    await newJobSeeker.save();

    try {
      await sendVerificationEmail({
        email: normalizedEmail,
        fullname: newJobSeeker.fullname,
        token: verificationToken
      });
    } catch (mailError) {
      console.error("Verification email failed:", mailError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Account created. Please verify your email before logging in.",
      requiresEmailVerification: true
    });
  } catch (error) {
    //console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong again",
    });
  }
};

//all jobs
export const fetchAllJobs = async (req, res) => {
  try {
    const jobs = await Job.find({
      paymentStatus: "paid",
      isPublished: true,
      deadline: { $gte: new Date() }
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      jobs
    });
  } catch (error) {
    //console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
};

// Apply for a published job
export const ApplyJob = async (req, res) => {

  const { user } = req;

  try {
    const jobId = req.params.id;
    const applicant = user;

    if (!jobId) {
      return res.status(400).json({
        success: false,
        message: "Job ID is required"
      });
    }

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found"
      });
    }

    if (!job.isPublished || job.paymentStatus !== "paid") {
      return res.status(400).json({
        success: false,
        message: "This job is not accepting applications"
      });
    }

    if (!job.deadline || new Date(job.deadline) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "The application deadline has passed"
      });
    }

    const existingApplication = await Application.findOne({
      job: job._id,
      applicant: applicant._id
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this job"
      });
    }

    const application = await Application.create({
      job: job._id,
      applicant: applicant._id,
      employer: job.employer,
      status: "pending"
    });

    try {
      await sendApplicationReceivedEmail({
        email: applicant.email,
        fullname: applicant.fullname,
        jobTitle: job.jobTitle,
        companyName: job.companyName,
        location: job.location,
        applicationId: application._id
      });
    } catch (mailError) {
      console.error("Application confirmation email failed:", mailError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Your application was submitted successfully",
      application
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this job"
      });
    }

    console.error("Apply job failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not submit your application"
    });
  }
};

// Get all jobs the logged-in job seeker has applied for
export const getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({
      applicant: req.user._id
    })
      .populate({
        path: "job",
        select: "jobTitle companyName location employmentType deadline isPublished paymentStatus"
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications
    });
  } catch (error) {
    console.error("Fetch applications failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load your applications"
    });
  }
};

export const getMyProfile = async (req, res) => {
  try {
    const profile = await User.findById(req.user._id).select(
      "fullname email phone location avatar role bio skills projects"
    );

    return res.status(200).json({
      success: true,
      profile
    });
  } catch (error) {
    console.error("Fetch profile failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load your profile"
    });
  }
};

export const addSkill = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Skill name is required"
      });
    }

    if (name.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Skill name must be 100 characters or fewer"
      });
    }

    const alreadyAdded = req.user.skills?.some(
      (skill) => skill.name.toLowerCase() === name.toLowerCase()
    );

    if (alreadyAdded) {
      return res.status(409).json({
        success: false,
        message: "You have already added this skill"
      });
    }

    await User.findByIdAndUpdate(
      req.user._id,
      { $push: { skills: { name } } },
      { runValidators: true }
    );

    return res.status(201).json({
      success: true,
      message: "Skill added successfully",
      skill: { name }
    });
  } catch (error) {
    console.error("Add skill failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not add the skill"
    });
  }
};

export const addProject = async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    const description = String(req.body.description || "").trim();
    const link = String(req.body.link || "").trim();
    const technologies = Array.isArray(req.body.technologies)
      ? req.body.technologies
      : String(req.body.technologies || "")
          .split(",")
          .map((technology) => technology.trim())
          .filter(Boolean);

    if (!title) {
      return res.status(400).json({
        success: false,
        message: "Project title is required"
      });
    }

    const project = {
      title,
      description,
      technologies,
      link
    };

    await User.findByIdAndUpdate(
      req.user._id,
      { $push: { projects: project } },
      { runValidators: true }
    );

    return res.status(201).json({
      success: true,
      message: "Project added successfully",
      project
    });
  } catch (error) {
    console.error("Add project failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not add the project"
    });
  }
};

export const updateMyProfile = async (req, res) => {
  try {
    const { fullname, phone, location, bio } = req.body;
    const updates = {};

    if (typeof fullname === "string") {
      const cleanName = fullname.trim();
      if (!cleanName) {
        return res.status(400).json({
          success: false,
          message: "Full name is required"
        });
      }
      updates.fullname = cleanName;
    }

    if (typeof phone === "string") updates.phone = phone.trim();
    if (typeof location === "string") updates.location = location.trim();
    if (typeof bio === "string") updates.bio = bio.trim();

    const profile = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("fullname email phone location avatar role bio skills projects");

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      profile
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "That phone number is already in use"
      });
    }
    console.error("Update profile failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update your profile"
    });
  }
};

export const deleteSkill = async (req, res) => {
  try {
    const { skillId } = req.params;
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { skills: { _id: skillId } }
    });

    return res.status(200).json({
      success: true,
      message: "Skill removed successfully"
    });
  } catch (error) {
    console.error("Delete skill failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not remove the skill"
    });
  }
};

export const deleteProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { projects: { _id: projectId } }
    });

    return res.status(200).json({
      success: true,
      message: "Project removed successfully"
    });
  } catch (error) {
    console.error("Delete project failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not remove the project"
    });
  }
};
