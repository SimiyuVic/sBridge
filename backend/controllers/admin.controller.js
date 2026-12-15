
import User from "../models/user.model.js";
import Job from "../models/job.model.js";
import Payment from "../models/payment.model.js";
import Application from "../models/applications.model.js";

export const fetchUsers = async (req, res) => {
    const { user } = req;
    try {
        const jobSeeker = await User.find({ role: "jobseeker" });

        if (!jobSeeker) {
            //console.log(error)
            return res.status(404).json({
                success: false,
                message: "No jobseekers currently found"
            });
        }

        const employers = await User.find({ role: "employer" });
        if (!employers) {
            //console.log(error)
            return res.status(404).json({
                success: false,
                message: "No employers currently found"
            });
        }

        return res.status(200).json({
            success: true,
            allUsers: {
                jobSeeker,
                employers
            }
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: " Something went wrong"
        });
    }
}

//dashboard count data
export const dashboardData = async (req, res) => {
    try {
        const userData = await User.countDocuments({ role: "jobseeker" });
        const employerData = await User.countDocuments({ role: "employer" });
        const jobData = await Job.countDocuments();
        const publishedJobData = await Job.countDocuments({
            isPublished: true,
            paymentStatus: "paid"
        });
        const applicationData = await Application.countDocuments();

        const [
            successfulPayments,
            failedPayments,
            pendingPayments,
            jobPayments,
            aiPayments
        ] = await Promise.all([
            Payment.find({ status: "success" }).select("amount purpose"),
            Payment.find({ status: "failed" }).select("amount purpose resultDescription"),
            Payment.find({ status: "pending" }).select("amount purpose"),
            Payment.find({ purpose: "job_posting", status: "success" }).select("amount"),
            Payment.find({ purpose: "ai_subscription", status: "success" }).select("amount")
        ]);

        const sumAmounts = (payments) =>
            payments.reduce((total, payment) => total + Number(payment.amount || 0), 0);
        const trend = [];
        for (let offset = 6; offset >= 0; offset -= 1) {
            const start = new Date();
            start.setHours(0, 0, 0, 0);
            start.setDate(start.getDate() - offset);
            const end = new Date(start);
            end.setDate(end.getDate() + 1);
            const [applications, jobs, successfulPayments] = await Promise.all([
                Application.countDocuments({ createdAt: { $gte: start, $lt: end } }),
                Job.countDocuments({ createdAt: { $gte: start, $lt: end } }),
                Payment.find({
                    status: "success",
                    createdAt: { $gte: start, $lt: end }
                }).select("amount")
            ]);
            trend.push({
                day: start.toLocaleDateString("en-US", { weekday: "short" }),
                applications,
                jobs,
                revenue: successfulPayments.reduce((total, payment) => total + Number(payment.amount || 0), 0)
            });
        }

        return res.status(200).json({
            success: true,
            userData,
            employerData,
            jobData,
            publishedJobData,
            applicationData,
            trend,
            payments: {
                successfulCount: successfulPayments.length,
                failedCount: failedPayments.length,
                pendingCount: pendingPayments.length,
                successfulAmount: sumAmounts(successfulPayments),
                jobPostingAmount: sumAmounts(jobPayments),
                aiSubscriptionAmount: sumAmounts(aiPayments),
                jobPostingCount: jobPayments.length,
                aiSubscriptionCount: aiPayments.length,
                failedByPurpose: failedPayments.reduce((totals, payment) => {
                    totals[payment.purpose] = (totals[payment.purpose] || 0) + 1;
                    return totals;
                }, {})
            }
        });

    } catch (error) {
        //console.log(error);
        return res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
}