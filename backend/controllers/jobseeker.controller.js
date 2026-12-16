import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import Application from "../models/applications.model.js";
import crypto from "crypto";
import {
  sendVerificationEmail,
  sendApplicationReceivedEmail
} from "../services/mail.service.js";
import { createNotification } from "./notification.controller.js";
import { cloudinary } from "../utils/cloudinary.js";
import { writeAudit } from "../services/security.service.js";
import ScrapedJob from "../models/ScrapedJob.js";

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
      const admins = await User.find({ role: "admin" }).select("_id");
      await Promise.all(admins.map((admin) => createNotification({
        recipient: admin._id,
        type: "account_created",
        title: "New job seeker registered",
        message: `${newJobSeeker.fullname} created a job seeker account.`,
        link: "/admin/job-seekers"
      })));
    } catch (notificationError) {
      console.error("Account notification failed:", notificationError.message);
    }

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
        const now = new Date();

        const [employerJobs, scrapedJobs] = await Promise.all([
            Job.find({
                paymentStatus: "paid",
                isPublished: true,
                deadline: { $gte: now }
            }).lean(),

            ScrapedJob.find({
                status: "approved",
                $or: [
                    { deadline: null },
                    { deadline: { $gte: now } }
                ]
            }).lean()
        ]);

        const formattedEmployerJobs = employerJobs.map(job => ({
            ...job,
            jobSource: "employer"
        }));

        const formattedScrapedJobs = scrapedJobs.map(job => ({
            ...job,
            jobSource: "scraped"
        }));

        const jobs = [
            ...formattedEmployerJobs,
            ...formattedScrapedJobs
        ].sort((a, b) => {
            const dateA = a.publishedAt || a.createdAt;
            const dateB = b.publishedAt || b.createdAt;

            return new Date(dateB) - new Date(dateA);
        });

        return res.status(200).json({
            success: true,
            total: jobs.length,
            jobs
        });

    } catch (error) {
        console.error("Fetch all jobs error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};


const uploadApplicationCv = (file) =>
  new Promise((resolve, reject) => {
    const originalName = String(file.originalname || "cv.pdf").slice(0, 255);

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "applicationCVs",
        resource_type: "raw",
        public_id: `${Date.now()}-${originalName.replace(/\.pdf$/i, "").replace(/[^a-z0-9_-]+/gi, "-")}.pdf`,
        overwrite: false
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalName,
          uploadedAt: new Date(),
          resourceType: "raw"
        });
      }
    );

    stream.end(file.buffer);
  });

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

    const coverLetter = String(req.body.coverLetter || "").trim();
    if (coverLetter.length < 50) {
      return res.status(400).json({
        success: false,
        message: "Cover letter must be at least 50 characters"
      });
    }
    if (coverLetter.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Cover letter must be 5000 characters or fewer"
      });
    }
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "A PDF CV is required"
      });
    }
    if (req.file.buffer.subarray(0, 4).toString("ascii") !== "%PDF") {
      return res.status(400).json({
        success: false,
        message: "The uploaded CV must contain a valid PDF"
      });
    }

    let cv;
    try {
      cv = await uploadApplicationCv(req.file);
    } catch (uploadError) {
      console.error("CV upload failed:", uploadError.message);
      return res.status(502).json({
        success: false,
        message: "Could not upload the CV"
      });
    }

    let preApplicationInsight;
    try {
      const rawInsight = JSON.parse(String(req.body.preApplicationInsight || "{}"));
      if (rawInsight && typeof rawInsight === "object") {
        preApplicationInsight = {
          qualificationScore: Math.min(100, Math.max(0, Number(rawInsight.qualificationScore) || 0)),
          qualification: ["strong", "partial", "low"].includes(rawInsight.qualification)
            ? rawInsight.qualification
            : "unknown",
          summary: String(rawInsight.summary || "").slice(0, 2000),
          matchedRequirements: Array.isArray(rawInsight.matchedRequirements)
            ? rawInsight.matchedRequirements.slice(0, 8).map(String)
            : [],
          missingRequirements: Array.isArray(rawInsight.missingRequirements)
            ? rawInsight.missingRequirements.slice(0, 8).map(String)
            : [],
          actionAdvice: String(rawInsight.actionAdvice || "").slice(0, 1000),
          analyzedAt: new Date()
        };
      }
    } catch {
      preApplicationInsight = undefined;
    }

    const application = await Application.create({
      job: job._id,
      applicant: applicant._id,
      employer: job.employer,
      status: "pending",
      coverLetter,
      cv,
      ...(preApplicationInsight ? { preApplicationInsight } : {})
    });

    await writeAudit({
      req,
      actor: applicant._id,
      action: "application.submitted",
      targetType: "application",
      targetId: String(application._id),
      details: { jobId: String(job._id), cvProvided: true }
    });

    try {
      await Promise.all([
        createNotification({
          recipient: applicant._id,
          type: "application_submitted",
          title: "Application submitted",
          message: `Your application for ${job.jobTitle} at ${job.companyName} was submitted.`,
          link: "/job-seeker/applications"
        }),
        createNotification({
          recipient: job.employer,
          type: "new_applicant",
          title: "New applicant",
          message: `${applicant.fullname} applied for ${job.jobTitle}.`,
          link: "/employer/applicants"
        })
      ]);
    } catch (notificationError) {
      console.error("Application notification failed:", notificationError.message);
    }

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
      { returnDocument: "after", runValidators: true }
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

export const getMyApplicationCv = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.applicationId,
      applicant: req.user._id
    }).select("cv");

    if (!application?.cv?.publicId) {
      return res.status(404).json({
        success: false,
        message: "CV not found"
      });
    }

    const resourceType = application.cv.url?.includes("/image/upload/")
      ? "image"
      : (application.cv.resourceType || "raw");
    const deliveryUrl = cloudinary.url(application.cv.publicId, {
      resource_type: resourceType,
      secure: true,
      sign_url: true,
      format: "pdf"
    });

    return res.redirect(deliveryUrl);
  } catch (error) {
    console.error("CV delivery failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not open the CV"
    });
  }
};

export const getOpportunityBrief = async (req, res) => {
  try {
    const profile = await User.findById(req.user._id).select("skills projects");
    const candidateParts = [
      ...(profile?.skills || []).map((skill) => skill.name),
      ...(profile?.projects || []).flatMap((project) => [
        ...(project.technologies || []),
        project.title,
        project.description
      ])
    ];
    const candidateText = candidateParts.join(" ").toLowerCase();

    const skillCatalog = [
      "react", "node.js", "node js", "javascript", "typescript", "python",
      "java", "c#", "c++", "php", "laravel", "django", "flask", "express",
      "mongodb", "mysql", "postgresql", "sql", "git", "github", "docker",
      "kubernetes", "aws", "azure", "html", "css", "tailwind", "bootstrap",
      "angular", "vue", "next.js", "nextjs", "rest", "api", "graphql",
      "figma", "photoshop", "illustrator", "ui", "ux", "cybersecurity",
      "linux", "excel", "accounting", "communication", "leadership",
      "customer service", "sales", "marketing", "seo", "data analysis",
      "machine learning", "tensorflow", "pandas", "excel"
    ];

    const jobs = await Job.find({
      isPublished: true,
      paymentStatus: "paid",
      deadline: { $gte: new Date() }
    })
      .select("jobTitle companyName location employmentType jobRequirements jobDescription")
      .sort({ createdAt: -1 })
      .limit(100);

    const userLocation = String(req.user.location || "").trim().toLowerCase();
    const candidates = jobs.map((job) => {
      const text = [
        job.jobTitle,
        job.jobDescription,
        job.jobRequirements
      ].join(" ").toLowerCase();

      const requiredSkills = [...new Set(skillCatalog.filter((skill) => text.includes(skill)))];
      const matchedSkills = requiredSkills.filter((skill) => candidateText.includes(skill));
      const missingSkills = requiredSkills.filter((skill) => !candidateText.includes(skill));
      const score = requiredSkills.length
        ? Math.round((matchedSkills.length / requiredSkills.length) * 100)
        : 0;
      const locationBoost = userLocation && String(job.location).toLowerCase().includes(userLocation) ? 10 : 0;

      return {
        jobId: job._id,
        jobTitle: job.jobTitle,
        companyName: job.companyName,
        location: job.location,
        employmentType: job.employmentType,
        matchScore: Math.min(score + locationBoost, 100),
        matchedSkills,
        gaps: missingSkills.slice(0, 3)
      };
    });

    const opportunities = candidates
      .filter((item) => item.gaps.length > 0)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5);

    const topGaps = [...new Set(opportunities.flatMap((item) => item.gaps))]
      .slice(0, 3);

    return res.status(200).json({
      success: true,
      profileStrength: {
        skillsAdded: profile?.skills?.length || 0,
        projectsAdded: profile?.projects?.length || 0
      },
      topGaps,
      opportunities
    });
  } catch (error) {
    console.error("Opportunity brief failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not build your opportunity brief"
    });
  }
};
