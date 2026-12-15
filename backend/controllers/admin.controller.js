
import User from "../models/user.model.js";
import Job from "../models/job.model.js";
import Payment from "../models/payment.model.js";
import Application from "../models/applications.model.js";
import Session from "../models/session.model.js";
import { writeAudit } from "../services/security.service.js";
import Notification from "../models/notification.model.js";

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
export const setUserAccountStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { action, reason } = req.body;

        if (!["suspend", "activate"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Action must be suspend or activate"
            });
        }

        const target = await User.findOne({
            _id: userId,
            role: { $in: ["employer", "jobseeker"] }
        }).select("fullname email role isSuspended");

        if (!target) {
            return res.status(404).json({
                success: false,
                message: "User account not found"
            });
        }

        if (action === "suspend") {
            target.isSuspended = true;
            target.suspendedAt = new Date();
            target.suspendedReason = String(reason || "").trim().slice(0, 500);
            await target.save();
            await Session.updateMany(
                { user: target._id, revokedAt: null },
                { $set: { revokedAt: new Date() } }
            );
        } else {
            target.isSuspended = false;
            target.suspendedAt = null;
            target.suspendedReason = "";
            await target.save();
        }

        await writeAudit({
            req,
            actor: req.user._id,
            action: `account.${action}`,
            targetType: "user",
            targetId: String(target._id),
            details: {
                role: target.role,
                reason: target.suspendedReason || ""
            }
        });

        return res.status(200).json({
            success: true,
            message: action === "suspend"
                ? "Account suspended successfully"
                : "Account activated successfully",
            user: target
        });
    } catch (error) {
        console.error("Update account status failed:", error.message);
        return res.status(500).json({
            success: false,
            message: "Could not update the account status"
        });
    }
};

export const deleteUserAccount = async (req, res) => {
    try {
        const { userId } = req.params;
        const target = await User.findOneAndDelete({
            _id: userId,
            role: { $in: ["employer", "jobseeker"] }
        }).select("fullname email role");

        if (!target) {
            return res.status(404).json({
                success: false,
                message: "User account not found"
            });
        }

        await Promise.all([
            Session.deleteMany({ user: target._id }),
            Job.deleteMany({ employer: target._id }),
            Application.deleteMany({
                $or: [{ applicant: target._id }, { employer: target._id }]
            })
        ]);

        await writeAudit({
            req,
            actor: req.user._id,
            action: "account.deleted",
            targetType: "user",
            targetId: String(target._id),
            details: { role: target.role }
        });

        return res.status(200).json({
            success: true,
            message: "Account deleted successfully"
        });
    } catch (error) {
        console.error("Delete account failed:", error.message);
        return res.status(500).json({
            success: false,
            message: "Could not delete the account"
        });
    }
};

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

        const alerts = [];
        if (failedPayments.length > 0) {
            alerts.push({
                severity: failedPayments.length >= 3 ? "high" : "medium",
                title: "Payment failures detected",
                message: `${failedPayments.length} payment attempt(s) failed. Review Daraja logs and affected users.`,
                link: "/admin"
            });
        }
        if (applicationData > 0) {
            const pendingApplications = await Application.countDocuments({ status: "pending" });
            if (pendingApplications > 0) {
                alerts.push({
                    severity: pendingApplications >= 5 ? "high" : "medium",
                    title: "Applications awaiting review",
                    message: `${pendingApplications} application(s) are still pending.`,
                    link: "/admin/jobs"
                });
            }
        }
        if (employerData > 0 && jobData === 0) {
            alerts.push({
                severity: "medium",
                title: "No jobs published",
                message: "Registered employers have not created any job listings.",
                link: "/admin/jobs"
            });
        }

        const adminUsers = await User.find({ role: "admin" }).select("_id");
        if (alerts.length > 0) {
            await Promise.all(adminUsers.flatMap((admin) =>
                alerts.map(async (alert) => {
                    const recent = await Notification.findOne({
                        recipient: admin._id,
                        title: alert.title,
                        isRead: false,
                        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
                    });
                    if (!recent) {
                        await Notification.create({
                            recipient: admin._id,
                            type: "system",
                            title: alert.title,
                            message: alert.message,
                            link: alert.link
                        });
                    }
                })
            ));
        }

        return res.status(200).json({
            success: true,
            userData,
            employerData,
            jobData,
            publishedJobData,
            applicationData,
            trend,
            alerts,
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