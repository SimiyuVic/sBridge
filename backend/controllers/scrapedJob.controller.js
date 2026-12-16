
import mongoose from "mongoose";
import ScrapedJob from "../models/ScrapedJob.js";

// Get scraped jobs with optional status filtering
export const getScrapedJobs = async (req, res) => {
    try {
        const {
            status = "pending_review",
            page = 1,
            limit = 20,
            search
        } = req.query;

        const allowedStatuses = [
            "pending_review",
            "approved",
            "rejected",
            "duplicate",
            "expired"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job status"
            });
        }

        const pageNumber = Math.max(1, Number(page) || 1);
        const pageLimit = Math.min(100, Math.max(1, Number(limit) || 20));

        const filter = { status };

        if (search) {
            filter.$or = [
                { jobTitle: { $regex: search, $options: "i" } },
                { companyName: { $regex: search, $options: "i" } }
            ];
        }

        const [jobs, total] = await Promise.all([
            ScrapedJob.find(filter)
                .sort({ publishedAt: -1, createdAt: -1 })
                .skip((pageNumber - 1) * pageLimit)
                .limit(pageLimit),

            ScrapedJob.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            total,
            page: pageNumber,
            pages: Math.ceil(total / pageLimit),
            jobs
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get one scraped job
export const getScrapedJobDetails = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await ScrapedJob.findById(id);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Scraped job not found"
            });
        }

        return res.status(200).json({
            success: true,
            job
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Approve a scraped job
export const approveScrapedJob = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await ScrapedJob.findById(id);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Scraped job not found"
            });
        }

        if (job.status !== "pending_review") {
            return res.status(400).json({
                success: false,
                message: "Only pending jobs can be approved"
            });
        }

        job.status = "approved";
        job.reviewedBy = req.user.userId;
        job.reviewedAt = new Date();

        await job.save();

        return res.status(200).json({
            success: true,
            message: "Job approved successfully",
            job
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Reject a scraped job
export const rejectScrapedJob = async (req, res) => {
    try {
        const { id } = req.params;
        const { rejectionReason } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await ScrapedJob.findById(id);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Scraped job not found"
            });
        }

        if (job.status !== "pending_review") {
            return res.status(400).json({
                success: false,
                message: "Only pending jobs can be rejected"
            });
        }

        job.status = "rejected";
        job.reviewedBy = req.user.userId;
        job.reviewedAt = new Date();
        job.rejectionReason = rejectionReason || "Rejected by administrator";

        await job.save();

        return res.status(200).json({
            success: true,
            message: "Job rejected successfully",
            job
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
