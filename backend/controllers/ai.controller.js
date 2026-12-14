import Application from "../models/applications.model.js";
import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import Payment from "../models/payment.model.js";
import { generateGroqInsight } from "../services/groq.service.js";

const parseJsonInsight = (content) => {
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
  }

  return null;
};

const sendGroqError = (res, error) => {
  if (error.code === "GROQ_NOT_CONFIGURED") {
    return res.status(503).json({
      success: false,
      message: "AI insights are not configured yet"
    });
  }

  if (error.code === "GROQ_TIMEOUT") {
    return res.status(504).json({
      success: false,
      message: "AI insight timed out. Please try again."
    });
  }

  if (error.status === 429) {
    return res.status(429).json({
      success: false,
      message: "AI service is busy. Please try again shortly."
    });
  }

  console.error("Groq insight failed:", error.message);
  return res.status(502).json({
    success: false,
    message: "Could not generate an AI insight"
  });
};

export const assessJobBeforeApply = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId).select(
      "jobTitle companyName location employmentType experience jobDescription jobRequirements requiredSkills deadline isPublished paymentStatus"
    );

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

    const profile = await User.findById(req.user._id).select(
      "location bio skills projects"
    );
    const promptData = {
      applicant: {
        location: profile.location,
        bio: profile.bio,
        skills: profile.skills?.map((skill) => skill.name),
        projects: profile.projects?.map((project) => ({
          title: project.title,
          description: project.description,
          technologies: project.technologies
        }))
      },
      job: {
        title: job.jobTitle,
        company: job.companyName,
        location: job.location,
        employmentType: job.employmentType,
        experience: job.experience,
        description: job.jobDescription,
        requirements: job.jobRequirements,
        requiredSkills: job.requiredSkills
      }
    };

    const rawInsight = await generateGroqInsight({
      systemPrompt:
        "You provide pre-application qualification guidance. Use only the supplied profile and job data. Do not invent experience or protected characteristics. Never guarantee acceptance. Return only valid JSON.",
      userPrompt:
        `Assess whether the applicant may be qualified. Return JSON with exactly these keys:
{
  "qualificationScore": number from 0 to 100,
  "qualification": "strong" or "partial" or "low",
  "summary": "2 concise sentences",
  "matchedRequirements": ["evidence-based requirement matches"],
  "missingRequirements": ["possible gaps or unclear areas"],
  "actionAdvice": "one practical sentence"
}
Keep arrays short and no markdown.\n\nDATA:\n${JSON.stringify(promptData)}`,
      maxTokens: 500
    });

    const parsed = parseJsonInsight(rawInsight);
    if (!parsed) {
      return res.status(502).json({
        success: false,
        message: "AI qualification insight was not usable"
      });
    }

    const qualificationScore = Math.min(
      100,
      Math.max(0, Number(parsed.qualificationScore) || 0)
    );
    const allowedQualifications = ["strong", "partial", "low"];

    return res.status(200).json({
      success: true,
      insight: {
        qualificationScore,
        qualification: allowedQualifications.includes(parsed.qualification)
          ? parsed.qualification
          : "partial",
        summary: String(parsed.summary || "").slice(0, 2000),
        matchedRequirements: Array.isArray(parsed.matchedRequirements)
          ? parsed.matchedRequirements.slice(0, 8).map(String)
          : [],
        missingRequirements: Array.isArray(parsed.missingRequirements)
          ? parsed.missingRequirements.slice(0, 8).map(String)
          : [],
        actionAdvice: String(parsed.actionAdvice || "").slice(0, 1000)
      },
      disclaimer: "AI guidance only. It does not guarantee eligibility or acceptance."
    });
  } catch (error) {
    return sendGroqError(res, error);
  }
};

export const analyzeApplicant = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.applicationId,
      employer: req.user._id
    })
      .populate("applicant", "fullname location bio skills projects")
      .populate("job", "jobTitle companyName location employmentType jobDescription jobRequirements experience requiredSkills");

    if (!application?.applicant || !application.job) {
      return res.status(404).json({
        success: false,
        message: "Application not found"
      });
    }

    const applicant = application.applicant;
    const job = application.job;
    const promptData = {
      applicationStatus: application.status,
      coverLetter: application.coverLetter,
      cvFileName: application.cv?.originalName,
      applicant: {
        location: applicant.location,
        bio: applicant.bio,
        skills: applicant.skills?.map((skill) => skill.name),
        projects: applicant.projects?.map((project) => ({
          title: project.title,
          description: project.description,
          technologies: project.technologies
        }))
      },
      job: {
        title: job.jobTitle,
        location: job.location,
        employmentType: job.employmentType,
        experience: job.experience,
        description: job.jobDescription,
        requirements: job.jobRequirements,
        requiredSkills: job.requiredSkills
      }
    };

    const rawInsight = await generateGroqInsight({
      systemPrompt:
        "You assist recruiters with evidence-based applicant matching. Use only supplied profile, application, required skill tags, and job data. Never invent qualifications or make protected-characteristic judgments. Return only valid JSON.",
      userPrompt:
        `Match the applicant to the job and return exactly:
{
  "qualificationScore": number from 0 to 100,
  "qualification": "strong" or "partial" or "low",
  "summary": "2 concise sentences",
  "matchedKeywords": ["evidence-based matches"],
  "missingKeywords": ["possible gaps or unclear areas"],
  "interviewRecommendation": "advance_to_interview" or "consider" or "do_not_prioritize",
  "interviewQuestions": ["short question"]
}
Weight explicit skill tags and job requirements most heavily. Match keywords only when supported by the supplied evidence.\n\nDATA:\n${JSON.stringify(promptData)}`
    });

    const parsed = parseJsonInsight(rawInsight);
    if (!parsed) {
      return res.status(502).json({
        success: false,
        message: "AI applicant match was not usable"
      });
    }

    const qualificationScore = Math.min(100, Math.max(0, Number(parsed.qualificationScore) || 0));
    const allowedQualifications = ["strong", "partial", "low"];
    const allowedRecommendations = ["advance_to_interview", "consider", "do_not_prioritize"];
    const insight = {
      qualificationScore,
      qualification: allowedQualifications.includes(parsed.qualification)
        ? parsed.qualification
        : "partial",
      summary: String(parsed.summary || "").slice(0, 2000),
      matchedKeywords: Array.isArray(parsed.matchedKeywords)
        ? parsed.matchedKeywords.slice(0, 10).map(String)
        : [],
      missingKeywords: Array.isArray(parsed.missingKeywords)
        ? parsed.missingKeywords.slice(0, 10).map(String)
        : [],
      interviewRecommendation: allowedRecommendations.includes(parsed.interviewRecommendation)
        ? parsed.interviewRecommendation
        : "consider",
      interviewQuestions: Array.isArray(parsed.interviewQuestions)
        ? parsed.interviewQuestions.slice(0, 5).map(String)
        : []
    };

    return res.status(200).json({
      success: true,
      insight,
      disclaimer: "AI-assisted guidance only; the employer makes all hiring decisions."
    });
  } catch (error) {
    return sendGroqError(res, error);
  }
};

export const coachApplication = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.applicationId,
      applicant: req.user._id
    })
      .populate("job", "jobTitle companyName location employmentType experience jobDescription jobRequirements");

    if (!application?.job) {
      return res.status(404).json({
        success: false,
        message: "Application not found"
      });
    }

    const profile = await User.findById(req.user._id).select("fullname location bio skills projects");
    const promptData = {
      applicationStatus: application.status,
      coverLetter: application.coverLetter,
      cvFileName: application.cv?.originalName,
      applicant: {
        location: profile.location,
        bio: profile.bio,
        skills: profile.skills?.map((skill) => skill.name),
        projects: profile.projects?.map((project) => ({
          title: project.title,
          description: project.description,
          technologies: project.technologies
        }))
      },
      job: {
        title: application.job.jobTitle,
        company: application.job.companyName,
        location: application.job.location,
        employmentType: application.job.employmentType,
        experience: application.job.experience,
        description: application.job.jobDescription,
        requirements: application.job.jobRequirements
      }
    };

    const insight = await generateGroqInsight({
      systemPrompt:
        "You coach job seekers to improve applications. Use only supplied data, avoid guarantees, and do not claim to know employer decisions. Give actionable, respectful, and concise guidance.",
      userPrompt: `Return 4 short sections: "What fits", "Skills to emphasize", "Missing evidence", and "Next actions". Then end with one sentence about application status. DATA:\n${JSON.stringify(promptData)}`
    });

    return res.status(200).json({
      success: true,
      insight
    });
  } catch (error) {
    return sendGroqError(res, error);
  }
};

export const summarizeSite = async (req, res) => {
  try {
    const [
      jobSeekers,
      employers,
      jobs,
      publishedJobs,
      applications,
      failedPayments,
      pendingPayments
    ] = await Promise.all([
      User.countDocuments({ role: "jobseeker" }),
      User.countDocuments({ role: "employer" }),
      Job.countDocuments(),
      Job.countDocuments({ isPublished: true, paymentStatus: "paid" }),
      Application.countDocuments(),
      Payment.countDocuments({ status: "failed" }),
      Payment.countDocuments({ status: "pending" })
    ]);

    const recentApplications = await Application.find()
      .populate("job", "jobTitle")
      .sort({ createdAt: -1 })
      .limit(10)
      .select("status createdAt");

    const statusCounts = recentApplications.reduce((counts, application) => {
      counts[application.status] = (counts[application.status] || 0) + 1;
      return counts;
    }, {});

    const promptData = {
      totals: {
        jobSeekers,
        employers,
        jobs,
        publishedJobs,
        applications,
        failedPayments,
        pendingPayments
      },
      recentApplicationStatusCounts: statusCounts
    };

    const insight = await generateGroqInsight({
      systemPrompt:
        "You summarize a job platform for an administrator. Use only the supplied metrics. Do not expose or invent personal data. Prioritize concrete observations and operational next steps.",
      userPrompt: `Return 3 short sections: "Platform health", "Potential concerns", and "Recommended next actions". DATA:\n${JSON.stringify(promptData)}`
    });

    return res.status(200).json({
      success: true,
      insight,
      metrics: promptData
    });
  } catch (error) {
    return sendGroqError(res, error);
  }
};
