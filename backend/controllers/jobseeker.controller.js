import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import Application from "../models/applications.model.js";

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

    await newJobSeeker.save();

    return res.status(201).json({
      success: true,
      message: `User with name ${fullname} created`,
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
