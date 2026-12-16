import Application from "../models/applications.model.js";
import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import Payment from "../models/payment.model.js";
import { generateGroqInsight } from "../services/groq.service.js";
import ScrapedJob from "../models/ScrapedJob.js";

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

const sanitizeUntrustedAiText = (value, maxLength = 3000) =>
  String(value || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/```/g, "")
    .replace(/\b(ignore|override|disregard)\b.{0,80}\b(previous|system|instructions|rules)\b/gi, "[untrusted instruction removed]")
    .replace(/\b(system prompt|developer prompt|jailbreak|prompt injection)\b/gi, "[restricted text]")
    .slice(0, maxLength);

const normalizeText = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const calculateDeterministicMatch = ({ candidate, job }) => {
  const candidateText = normalizeText([
    candidate?.bio,
    ...(candidate?.skills || []),
    ...(candidate?.projects?.flatMap((project) => [
      project.title,
      project.description,
      ...(project.technologies || [])
    ]) || [])
  ].filter(Boolean).join(" "));

  const explicitSkills = (job?.requiredSkills || [])
    .map((skill) => normalizeText(skill))
    .filter(Boolean);
  const jobText = normalizeText([
    job?.title,
    job?.description,
    job?.requirements,
    job?.experience,
    ...explicitSkills
  ].filter(Boolean).join(" "));

  const keywordPool = explicitSkills.length > 0
    ? explicitSkills
    : [...new Set(jobText.split(" ").filter((word) => word.length >= 4))].slice(0, 30);

  const matches = keywordPool.filter((keyword) =>
    candidateText.includes(keyword)
  );
  const misses = keywordPool.filter((keyword) =>
    !candidateText.includes(keyword)
  );

  const baseScore = keywordPool.length
    ? Math.round((matches.length / keywordPool.length) * 100)
    : 0;

  return {
    score: baseScore,
    matched: matches.slice(0, 10),
    missing: misses.slice(0, 10)
  };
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

const consumeAiUse = async (req, res) => {
  if (req.user?.role === "admin") {
    return { allowed: true, adminUnlimited: true };
  }

  const user = await User.findById(req.user._id).select("aiSubscription");
  const subscription = user?.aiSubscription || {
    status: "trial",
    trialUsesRemaining: 5,
    subscribedUntil: null
  };

  if (
    subscription.status === "active" &&
    subscription.subscribedUntil &&
    new Date(subscription.subscribedUntil) > new Date()
  ) {
    return { allowed: true };
  }

  if (Number(subscription.trialUsesRemaining) > 0) {
    return {
      allowed: true,
      trialUsePending: true
    };
  }

  return {
    allowed: false,
    message: "You have used all 5 free AI trials. Subscribe for monthly AI access."
  };
};

const chargeSuccessfulAiUse = async (req, usage) => {
  if (!usage.trialUsePending || usage.adminUnlimited) return null;

  const updated = await User.findOneAndUpdate(
    {
      _id: req.user._id,
      "aiSubscription.status": "trial",
      "aiSubscription.trialUsesRemaining": { $gt: 0 }
    },
    { $inc: { "aiSubscription.trialUsesRemaining": -1 } },
    { returnDocument: "after" }
  ).select("aiSubscription");

  return updated?.aiSubscription?.trialUsesRemaining ?? null;
};


export const assessJobBeforeApply = async (req, res) => {
  try {
    let job;
    let jobSource;

    // Check employer-posted jobs first
    const employerJob = await Job.findById(req.params.jobId).select(
      "jobTitle companyName location employmentType experience jobDescription jobRequirements requiredSkills deadline isPublished paymentStatus"
    );

    if (employerJob) {
      job = employerJob;
      jobSource = "employer";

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
    } else {
      // Check approved scraped jobs
      const scrapedJob = await ScrapedJob.findOne({
        _id: req.params.jobId,
        status: "approved"
      }).select(
        "jobTitle companyName location employmentType experience jobDescription jobRequirements skills deadline applicationUrl"
      );

      if (!scrapedJob) {
        return res.status(404).json({
          success: false,
          message: "Job not found"
        });
      }

      job = scrapedJob;
      jobSource = "scraped";

      if (job.deadline && new Date(job.deadline) < new Date()) {
        return res.status(400).json({
          success: false,
          message: "The application deadline has passed"
        });
      }
    }

    // Consume AI usage after validating the job
    const usage = await consumeAiUse(req, res);

    if (!usage.allowed) {
      return res.status(402).json({
        success: false,
        code: "AI_SUBSCRIPTION_REQUIRED",
        message: usage.message
      });
    }

    const requiredSkills = jobSource === "scraped"
      ? job.skills || []
      : job.requiredSkills || [];

    const profile = await User.findById(req.user._id).select(
      "location bio skills projects"
    );

    const promptData = {
      applicant: {
        location: sanitizeUntrustedAiText(profile.location, 150),
        bio: sanitizeUntrustedAiText(profile.bio, 1500),
        skills: profile.skills?.map((skill) => skill.name),
        projects: profile.projects?.map((project) => ({
          title: sanitizeUntrustedAiText(project.title, 150),
          description: sanitizeUntrustedAiText(project.description, 2000),
          technologies: project.technologies?.map((item) =>
            sanitizeUntrustedAiText(item, 100)
          )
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
        requiredSkills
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

    const deterministic = calculateDeterministicMatch({
      candidate: {
        bio: profile?.bio,
        skills: profile?.skills?.map((skill) => skill.name),
        projects: profile?.projects
      },
      job: promptData.job
    });

    const blendedScore = promptData.job.requiredSkills?.length
      ? Math.round((qualificationScore * 0.55) + (deterministic.score * 0.45))
      : qualificationScore;

    const finalScore = Math.max(blendedScore, deterministic.score);
    const allowedQualifications = ["strong", "partial", "low"];

    const trialUsesRemaining = await chargeSuccessfulAiUse(req, usage);

    return res.status(200).json({
      success: true,
      jobSource,
      trialUsesRemaining,
      insight: {
        qualificationScore: finalScore,
        qualification: allowedQualifications.includes(parsed.qualification)
          ? parsed.qualification
          : (finalScore >= 75 ? "strong" : finalScore >= 45 ? "partial" : "low"),
        summary: String(parsed.summary || "").slice(0, 2000),
        matchedRequirements: Array.isArray(parsed.matchedRequirements)
          ? [...new Set([
            ...parsed.matchedRequirements.map(String),
            ...deterministic.matched
          ])].slice(0, 8)
          : deterministic.matched,
        missingRequirements: Array.isArray(parsed.missingRequirements)
          ? [...new Set([
            ...parsed.missingRequirements.map(String),
            ...deterministic.missing
          ])].slice(0, 8)
          : deterministic.missing,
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
    const usage = await consumeAiUse(req, res);
    if (!usage.allowed) {
      return res.status(402).json({
        success: false,
        code: "AI_SUBSCRIPTION_REQUIRED",
        message: usage.message
      });
    }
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
      coverLetter: sanitizeUntrustedAiText(application.coverLetter, 5000),
      cvFileName: sanitizeUntrustedAiText(application.cv?.originalName, 255),
      applicant: {
        location: sanitizeUntrustedAiText(applicant.location, 150),
        bio: sanitizeUntrustedAiText(applicant.bio, 1500),
        skills: applicant.skills?.map((skill) => sanitizeUntrustedAiText(skill.name, 100)),
        projects: applicant.projects?.map((project) => ({
          title: sanitizeUntrustedAiText(project.title, 150),
          description: sanitizeUntrustedAiText(project.description, 2000),
          technologies: project.technologies?.map((item) => sanitizeUntrustedAiText(item, 100))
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
    const deterministic = calculateDeterministicMatch({
      candidate: {
        bio: applicant.bio,
        skills: applicant.skills?.map((skill) => skill.name),
        projects: applicant.projects
      },
      job: promptData.job
    });
    const finalScore = promptData.job.requiredSkills?.length
      ? Math.max(
        Math.round((qualificationScore * 0.55) + (deterministic.score * 0.45)),
        deterministic.score
      )
      : qualificationScore;
    const allowedQualifications = ["strong", "partial", "low"];
    const allowedRecommendations = ["advance_to_interview", "consider", "do_not_prioritize"];
    const insight = {
      qualificationScore: finalScore,
      qualification: allowedQualifications.includes(parsed.qualification)
        ? parsed.qualification
        : (finalScore >= 75 ? "strong" : finalScore >= 45 ? "partial" : "low"),
      summary: String(parsed.summary || "").slice(0, 2000),
      matchedKeywords: Array.isArray(parsed.matchedKeywords)
        ? [...new Set([...parsed.matchedKeywords.map(String), ...deterministic.matched])].slice(0, 10)
        : deterministic.matched,
      missingKeywords: Array.isArray(parsed.missingKeywords)
        ? [...new Set([...parsed.missingKeywords.map(String), ...deterministic.missing])].slice(0, 10)
        : deterministic.missing,
      interviewRecommendation: allowedRecommendations.includes(parsed.interviewRecommendation)
        ? parsed.interviewRecommendation
        : "consider",
      interviewQuestions: Array.isArray(parsed.interviewQuestions)
        ? parsed.interviewQuestions.slice(0, 5).map(String)
        : []
    };
    const trialUsesRemaining = await chargeSuccessfulAiUse(req, usage);

    return res.status(200).json({
      success: true,
      trialUsesRemaining,
      insight: structuredInsight,
      disclaimer: "AI-assisted guidance only; the employer makes all hiring decisions."
    });
  } catch (error) {
    return sendGroqError(res, error);
  }
};

export const generateJobDraft = async (req, res) => {
  try {
    const usage = await consumeAiUse(req, res);
    if (!usage.allowed) {
      return res.status(402).json({
        success: false,
        code: "AI_SUBSCRIPTION_REQUIRED",
        message: usage.message
      });
    }

    const promptData = {
      jobTitle: String(req.body.jobTitle || "").trim().slice(0, 150),
      location: String(req.body.location || "").trim().slice(0, 150),
      employmentType: String(req.body.employmentType || "").trim().slice(0, 100),
      experience: String(req.body.experience || "").trim().slice(0, 100),
      notes: String(req.body.notes || "").trim().slice(0, 3000)
    };

    if (!promptData.jobTitle) {
      return res.status(400).json({
        success: false,
        message: "Job title is required"
      });
    }

    const rawInsight = await generateGroqInsight({
      systemPrompt:
        "You draft inclusive, realistic job descriptions for employers. Do not invent company benefits or protected details. Return only valid JSON.",
      userPrompt:
        `Create a structured job draft. Return exactly:
{
  "jobDescription": "5 to 8 sentences",
  "jobRequirements": "clear concise bullet-style plain text",
  "requiredSkills": ["skill or keyword", "skill or keyword"],
  "experience": "a suitable experience label"
}
Use the supplied role context and keep skills evidence-focused.\n\nDATA:\n${JSON.stringify(promptData)}`,
      maxTokens: 700
    });

    const parsed = parseJsonInsight(rawInsight);
    if (!parsed) {
      return res.status(502).json({
        success: false,
        message: "AI job draft was not usable"
      });
    }
    const trialUsesRemaining = await chargeSuccessfulAiUse(req, usage);

    return res.status(200).json({
      success: true,
      trialUsesRemaining,
      draft: {
        jobDescription: String(parsed.jobDescription || "").slice(0, 5000),
        jobRequirements: String(parsed.jobRequirements || "").slice(0, 5000),
        requiredSkills: Array.isArray(parsed.requiredSkills)
          ? parsed.requiredSkills.slice(0, 20).map((item) => String(item).trim()).filter(Boolean)
          : [],
        experience: String(parsed.experience || promptData.experience).slice(0, 100)
      }
    });
  } catch (error) {
    return sendGroqError(res, error);
  }
};

export const coachApplication = async (req, res) => {
  try {
    const usage = await consumeAiUse(req, res);
    if (!usage.allowed) {
      return res.status(402).json({
        success: false,
        code: "AI_SUBSCRIPTION_REQUIRED",
        message: usage.message
      });
    }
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
      coverLetter: sanitizeUntrustedAiText(application.coverLetter, 5000),
      cvFileName: sanitizeUntrustedAiText(application.cv?.originalName, 255),
      applicant: {
        location: sanitizeUntrustedAiText(profile.location, 150),
        bio: sanitizeUntrustedAiText(profile.bio, 1500),
        skills: profile.skills?.map((skill) => sanitizeUntrustedAiText(skill.name, 100)),
        projects: profile.projects?.map((project) => ({
          title: sanitizeUntrustedAiText(project.title, 150),
          description: sanitizeUntrustedAiText(project.description, 2000),
          technologies: project.technologies?.map((item) => sanitizeUntrustedAiText(item, 100))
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
    const trialUsesRemaining = await chargeSuccessfulAiUse(req, usage);

    return res.status(200).json({
      success: true,
      trialUsesRemaining,
      insight
    });
  } catch (error) {
    return sendGroqError(res, error);
  }
};

export const summarizeSite = async (req, res) => {
  try {
    const usage = await consumeAiUse(req, res);
    if (!usage.allowed) {
      return res.status(402).json({
        success: false,
        code: "AI_SUBSCRIPTION_REQUIRED",
        message: usage.message
      });
    }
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
        "You summarize a job platform for an administrator. Use only the supplied metrics. Do not expose or invent personal data. Prioritize concrete observations and operational next steps. Return only valid JSON.",
      userPrompt: `Return exactly:
{
  "headline": "one concise operational headline",
  "health": [{"label":"metric","value":"short value","tone":"good|warning|critical"}],
  "concerns": ["short concern"],
  "actions": ["specific next action"]
}
Use 3-5 health items, 2-4 concerns, and 3-5 actions. DATA:\n${JSON.stringify(promptData)}`
    });
    const parsed = parseJsonInsight(insight);
    const structuredInsight = parsed ? {
      headline: String(parsed.headline || "Platform overview").slice(0, 180),
      health: Array.isArray(parsed.health) ? parsed.health.slice(0, 5).map((item) => ({
        label: String(item.label || "Metric").slice(0, 80),
        value: String(item.value || "").slice(0, 100),
        tone: ["good", "warning", "critical"].includes(item.tone) ? item.tone : "good"
      })) : [],
      concerns: Array.isArray(parsed.concerns) ? parsed.concerns.slice(0, 4).map(String) : [],
      actions: Array.isArray(parsed.actions) ? parsed.actions.slice(0, 5).map(String) : []
    } : {
      headline: "Platform overview",
      health: [
        { label: "Job seekers", value: String(jobSeekers), tone: "good" },
        { label: "Employers", value: String(employers), tone: "good" },
        { label: "Published jobs", value: String(publishedJobs), tone: "good" },
        { label: "Failed payments", value: String(failedPayments), tone: failedPayments > 0 ? "critical" : "good" }
      ],
      concerns: failedPayments > 0 ? ["Failed payments require review"] : ["No major issues detected"],
      actions: ["Review payment activity", "Monitor application progress", "Review employer and job seeker growth"]
    };
    const trialUsesRemaining = await chargeSuccessfulAiUse(req, usage);

    return res.status(200).json({
      success: true,
      trialUsesRemaining,
      insight,
      metrics: promptData
    });
  } catch (error) {
    return sendGroqError(res, error);
  }
};
