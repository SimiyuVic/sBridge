// This controller initiates an M-Pesa STK Push and creates a payment record.

import { initiateStkPush } from "../services/daraja.service.js";
import Job from "../models/job.model.js";
import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";

export const initiatePayment = async (req, res) => {
  let payment;

  try {
    // Get the authenticated user and payment details from the request.
    const { user } = req;
    const { phoneNumber, jobId } = req.body;

    // Ensure the required payment details have been provided.
    if (!phoneNumber || !jobId) {
      return res.status(400).json({
        success: false,
        message: "Phone number and job ID are required"
      });
    }

    // Ensure the user is authenticated before proceeding with payment.
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Please log in before making a payment"
      });
    }

    // Find the job the employer wants to pay for.
    const job = await Job.findById(jobId);

    // Stop the payment process if the job does not exist.
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found"
      });
    }

    // Ensure the authenticated employer owns the job being paid for.
    if (String(job.employer) !== String(user._id)) {
      return res.status(403).json({
        success: false,
        message: "You can only pay for your own job"
      });
    }

    // Prevent employers from paying for jobs that are already paid for or published.
    if (job.paymentStatus === "paid" || job.isPublished) {
      return res.status(409).json({
        success: false,
        message: "This job has already been paid for or published"
      });
    }

    // Retrieve the job posting fee from the backend environment variables.
    const amount = Number(process.env.JOB_POSTING_FEE);

    // Ensure the configured payment amount is a valid positive integer.
    if (!Number.isInteger(amount) || amount < 1) {
      throw new Error("Invalid job posting fee configuration");
    }

    // Create a pending payment record before initiating the STK Push.
    payment = await Payment.create({
      jobId: job._id,
      phoneNumber,
      amount,
      status: "pending"
    });

    // Temporarily mark the job as awaiting payment.
    job.paymentStatus = "pending";
    await job.save();

    // Initiate the M-Pesa STK Push using the phone number and job ID.
    const result = await initiateStkPush({
      phoneNumber,
      jobId: job._id
    });

    // Store the CheckoutRequestID returned by Daraja to identify the STK Push transaction.
    payment.checkoutRequestId = result.CheckoutRequestID;

    // Store the MerchantRequestID returned by Daraja to identify the original payment request.
    payment.merchantRequestId = result.MerchantRequestID;

    // Save the Daraja transaction identifiers for callback verification.
    await payment.save();

    // Send the payment initiation details back to the frontend.
    return res.status(200).json({
      success: true,
      message: result.CustomerMessage || "STK Push request initiated",
      paymentId: payment._id,
      checkoutRequestId: payment.checkoutRequestId
    });

  } catch (error) {
    console.error("Payment initiation failed:", error.message);

    // Mark the payment as failed if Daraja did not return a checkout request ID.
    if (payment && !payment.checkoutRequestId) {
      payment.status = "failed";
      payment.resultDescription = "STK Push initiation failed";

      // Save the failed payment attempt in the database.
      await payment.save().catch((saveError) => {
        console.error("Could not update payment:", saveError.message);
      });

      // Reset the job's payment status because payment initiation failed.
      await Job.findByIdAndUpdate(payment.jobId, {
        paymentStatus: "unpaid"
      }).catch((saveError) => {
        console.error("Could not reset job status:", saveError.message);
      });
    }

    // Inform the frontend that the payment initiation was unsuccessful.
    return res.status(502).json({
      success: false,
      message: "Could not initiate M-Pesa payment"
    });
  }
};

export const initiateAiSubscription = async (req, res) => {
  let payment;

  try {
    const { user } = req;
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required"
      });
    }

    const amount = Number(process.env.AI_SUBSCRIPTION_FEE);
    const configuredAmount = Number.isInteger(amount) && amount >= 1 ? amount : 500;

    payment = await Payment.create({
      userId: user._id,
      phoneNumber,
      amount: configuredAmount,
      purpose: "ai_subscription",
      status: "pending"
    });

    const result = await initiateStkPush({
      phoneNumber,
      jobId: `ai-${user._id}`,
      amount: configuredAmount,
      purpose: "ai_subscription"
    });

    payment.checkoutRequestId = result.CheckoutRequestID;
    payment.merchantRequestId = result.MerchantRequestID;
    await payment.save();

    return res.status(200).json({
      success: true,
      message: result.CustomerMessage || "AI subscription payment initiated",
      paymentId: payment._id,
      amount: configuredAmount
    });
  } catch (error) {
    console.error("AI subscription payment failed:", error.message);
    if (payment && !payment.checkoutRequestId) {
      payment.status = "failed";
      payment.resultDescription = "STK Push initiation failed";
      await payment.save().catch(() => {});
    }
    return res.status(502).json({
      success: false,
      message: "Could not initiate AI subscription payment"
    });
  }
};

export const getAiSubscriptionStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("aiSubscription");
    const subscription = user?.aiSubscription || {
      status: "trial",
      trialUsesRemaining: 5,
      subscribedUntil: null
    };

    return res.status(200).json({
      success: true,
      aiSubscription: subscription
    });
  } catch (error) {
    console.error("AI subscription status failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load AI subscription status"
    });
  }
};