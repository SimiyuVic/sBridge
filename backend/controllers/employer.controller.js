import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import Job from "../models/job.model.js";
import Payment from "../models/payment.model.js";
import Application from "../models/applications.model.js";
import crypto from "crypto";
import {
  sendVerificationEmail,
  sendApplicationStatusEmail
} from "../services/mail.service.js";
import { createNotification } from "./notification.controller.js";
import { writeAudit } from "../services/security.service.js";
import { cloudinary } from "../utils/cloudinary.js";

export const createUser = async (req, res) => {
  try {
    const { fullname, email, phone, location, password } = req.body;
    //validation
    if (!fullname || !email || !phone || !location || !password) {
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
    const newEmployer = new User({
      fullname,
      email: normalizedEmail,
      phone,
      location,
      password: hashedPassword,
      role: "employer",
    });

    const verificationToken = crypto.randomBytes(32).toString("hex");
    newEmployer.emailVerificationTokenHash = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");
    newEmployer.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    newEmployer.isEmailVerified = false;

    await newEmployer.save();

    try {
      const admins = await User.find({ role: "admin" }).select("_id");
      await Promise.all(admins.map((admin) => createNotification({
        recipient: admin._id,
        type: "account_created",
        title: "New employer registered",
        message: `${newEmployer.fullname} created an employer account.`,
        link: "/admin/employers"
      })));
    } catch (notificationError) {
      console.error("Employer account notification failed:", notificationError.message);
    }

    try {
      await sendVerificationEmail({
        email: normalizedEmail,
        fullname: newEmployer.fullname,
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

//create a job
export const createJob = async (req, res) => {

  const { user } = req;

  try {

    const {
      jobTitle, location, employmentType, jobDescription, jobRequirements,
      experience, deadline, requiredSkills
    } = req.body;

    if (!jobTitle || !location || !employmentType || !jobDescription || !jobRequirements || !experience || !deadline) {
      return res.status(400).json({
        success: false,
        message: "All Job details needed"
      });
    }

    // Validate deadline
    const jobDeadline = new Date(deadline);

    if (isNaN(jobDeadline.getTime()) || jobDeadline <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Job deadline must be a valid future date."
      });
    }

    const normalizedSkills = Array.isArray(requiredSkills)
      ? [...new Set(requiredSkills
          .map((skill) => String(skill).trim())
          .filter(Boolean))]
          .slice(0, 20)
      : [];

    const newJob = new Job({
      jobTitle,
      location,
      employmentType,
      jobDescription,
      jobRequirements,
      experience,
      requiredSkills: normalizedSkills,
      deadline: jobDeadline,
      companyName: user.fullname,
      employer: user._id,
      paymentStatus: "unpaid",
      isPublished: false
    });

    await newJob.save();
    await writeAudit({
      req,
      actor: user._id,
      action: "job.created",
      targetType: "job",
      targetId: String(newJob._id),
      details: { title: newJob.jobTitle }
    });

    return res.status(201).json({
      success: true,
      message: "Job created, but not published yet"
    });

  } catch (error) {
   // console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
};

//fetch jobs
export const employerJobs = async (req, res) => {
  try {
    const { user } = req;
    const jobs = await Job.find({
      employer: user._id
    });

    const staleBefore = new Date(Date.now() - 15 * 60 * 1000);

    for (const job of jobs) {
      if (job.paymentStatus !== "pending") continue;

      const latestPayment = await Payment.findOne({ jobId: job._id })
        .sort({ createdAt: -1 });

      if (latestPayment?.status === "failed") {
        job.paymentStatus = "unpaid";
        job.isPublished = false;
        await job.save();
      } else if (latestPayment?.status === "pending" &&
        latestPayment.createdAt < staleBefore) {
        job.paymentStatus = "unpaid";
        job.isPublished = false;
        await job.save();
      }
    }

    return res.status(200).json({
      success: true,
      jobs
    });
  } catch (error) {
   // console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
};

//employer dasbhoard
export const dashboardData = async (req, res) => {
  const { user } = req;
  try {

    //fetch jobs
    const employerId = user._id;
    const jobData = await Job.countDocuments({ employer: employerId });

    //active jobs
    const activeJobs = await Job.countDocuments({ employer: employerId, isPublished: true });
    const applicantCount = await Application.countDocuments({ employer: employerId });

    return res.status(200).json({
      success: true,
      allJobs: {
        jobData,
        activeJobs,
        applicantCount
      }
    });
  }
  catch (error) {
    //console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
};


//edit jobs
export const updateJob = async (req, res) => {
  try {
    //receive the id of the job
    const jobId = req.params.id;

    const { jobTitle, location, jobDescription, jobRequirements, requiredSkills } = req.body;

    if (!jobId) {
      return res.status(404).json({
        success: false,
        message: "No such job exists"
      });
    }

    if (!jobTitle || !location || !jobDescription || !jobRequirements) {
      return res.status(400).json({
        success: false,
        message: "All job fields are required"
      });
    }

    const normalizedSkills = Array.isArray(requiredSkills)
      ? [...new Set(requiredSkills
          .map((skill) => String(skill).trim())
          .filter(Boolean))]
          .slice(0, 20)
      : undefined;

    const updatedJob = await Job.findOneAndUpdate(
      { _id: jobId, employer: req.user._id },
      {
        $set: {
          jobTitle,
          location,
          jobDescription,
          jobRequirements,
          ...(normalizedSkills ? { requiredSkills: normalizedSkills } : {})
        },
      },
      {
        returnDocument: true,          // Return the modified document rather than the original
        runValidators: true // Enforce schema validation rules on update
      }
    );

    if (!updatedJob) {
      return res.status(404).json({
        success: false,
        message: "No job updated"
      })
    }

    return res.status(200).json({
      success: true,
      message: "Job updated successfully"
    });

  }
  catch (error) {
    //console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
};

//delete jobs
export const deleteJob = async (req, res) => {
  try {
    const { user } = req;
    const jobId = req.params.id;

    if (!jobId) {
      return res.status(404).json({
        success: false,
        message: "No job found"
      });
    }

    // Delete only if the job belongs to the logged-in employer
    const deletedJob = await Job.findOneAndDelete({
      _id: jobId,
      employer: req.user._id
    });

    if (!deletedJob) {
      return res.status(404).json({
        success: false,
        message: "Job not found or you are not authorized to delete it"
      });
    }
    await writeAudit({
      req,
      actor: req.user._id,
      action: "job.deleted",
      targetType: "job",
      targetId: String(deletedJob._id),
      details: { title: deletedJob.jobTitle }
    });

    return res.status(200).json({
      success: true,
      message: "Job deleted successfully"
    });

  }
  catch (error) {
    //console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
}

// Get every applicant for jobs owned by the logged-in employer
export const getJobApplicants = async (req, res) => {
  try {
    const applications = await Application.find({
      employer: req.user._id
    })
      .populate({
        path: "applicant",
        select: "fullname email phone location"
      })
      .populate({
        path: "job",
        select: "jobTitle location employmentType deadline"
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications
    });
  } catch (error) {
    console.error("Fetch applicants failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load applicants"
    });
  }
};

export const getApplicantCv = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.applicationId,
      employer: req.user._id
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

    await writeAudit({
      req,
      actor: req.user._id,
      action: "application.cv_opened",
      targetType: "application",
      targetId: String(application._id),
      result: "success"
    });

    return res.redirect(deliveryUrl);
  } catch (error) {
    console.error("Applicant CV delivery failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not open the CV"
    });
  }
};

export const getApplicantProfile = async (req, res) => {
  try {
    const applicantId = req.params.applicantId;

    const application = await Application.findOne({
      applicant: applicantId,
      employer: req.user._id
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "This applicant has not applied to one of your jobs"
      });
    }

    const profile = await User.findById(applicantId).select(
      "fullname email phone location avatar role bio skills projects"
    );

    if (!profile || profile.role !== "jobseeker") {
      return res.status(404).json({
        success: false,
        message: "Applicant profile not found"
      });
    }

    return res.status(200).json({
      success: true,
      profile
    });
  } catch (error) {
    console.error("Fetch applicant profile failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load the applicant profile"
    });
  }
};

export const updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status } = req.body;
    const allowedStatuses = ["pending", "reviewed", "shortlisted", "rejected", "accepted"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status"
      });
    }

    const application = await Application.findOne({
      _id: applicationId,
      employer: req.user._id
    }).populate("applicant", "fullname email")
      .populate("job", "jobTitle");

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found"
      });
    }

    if (application.status !== status) {
      application.status = status;
      application.statusHistory.push({
        status,
        changedAt: new Date()
      });
    }
    await application.save();

    await writeAudit({
      req,
      actor: req.user._id,
      action: "application.status_changed",
      targetType: "application",
      targetId: String(application._id),
      details: { status, applicantId: String(application.applicant._id), jobId: String(application.job?._id || "") }
    });

    if (application.status !== "pending" || status !== "pending") {
      try {
        await createNotification({
          recipient: application.applicant._id,
          type: "application_status",
          title: "Application status updated",
          message: `Your application for ${application.job?.jobTitle || "a job"} is now ${status}.`,
          link: "/job-seeker/applications"
        });
      } catch (notificationError) {
        console.error("Application status notification failed:", notificationError.message);
      }
    }

    if (application.applicant?.email && application.job?.jobTitle) {
      try {
        await sendApplicationStatusEmail({
          email: application.applicant.email,
          fullname: application.applicant.fullname,
          jobTitle: application.job.jobTitle,
          status
        });
      } catch (mailError) {
        console.error("Application status email failed:", mailError.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: `Application marked as ${status}`,
      application
    });
  } catch (error) {
    console.error("Update application status failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update the application status"
    });
  }
};