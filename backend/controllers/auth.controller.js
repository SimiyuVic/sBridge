import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Job from "../models/job.model.js";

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
      user: user.role,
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

    //checj passwors
    const isMatch = await User.findOne({password});
    

  } catch (error) {
    //console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something wemt wrong"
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

