
import ScrapedJob from "../models/ScrapedJob.js";

// Get approved external jobs
export const getPublicScrapedJobs = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 12,
            search,
            location,
            employmentType
        } = req.query;

        const pageNumber = Math.max(1, Number(page) || 1);
        const pageLimit = Math.min(50, Math.max(1, Number(limit) || 12));

        const filter = {
            status: "approved",
            $or: [
                { deadline: null },
                { deadline: { $gte: new Date() } }
            ]
        };

        if (search) {
            filter.$and = [
                {
                    $or: [
                        { jobTitle: { $regex: search, $options: "i" } },
                        { companyName: { $regex: search, $options: "i" } },
                        { jobDescription: { $regex: search, $options: "i" } }
                    ]
                }
            ];
        }

        if (location) {
            filter.location = {
                $regex: location,
                $options: "i"
            };
        }

        if (employmentType) {
            filter.employmentType = employmentType;
        }

        const [jobs, total] = await Promise.all([
            ScrapedJob.find(filter)
                .select(
                    "jobTitle companyName companyLogo location employmentType jobDescription jobRequirements experience salary deadline applicationUrl source sourceUrl publishedAt skills isRemote createdAt"
                )
                .sort({ publishedAt: -1, createdAt: -1 })
                .skip((pageNumber - 1) * pageLimit)
                .limit(pageLimit)
                .lean(),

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

// Get a single approved external job
export const getPublicScrapedJobDetails = async (req, res) => {
    try {
        const job = await ScrapedJob.findOne({
            _id: req.params.id,
            status: "approved",
            $or: [
                { deadline: null },
                { deadline: { $gte: new Date() } }
            ]
        }).select(
            "jobTitle companyName companyLogo location employmentType jobDescription jobRequirements experience salary deadline applicationUrl source sourceUrl publishedAt skills isRemote"
        );

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found or no longer available"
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
