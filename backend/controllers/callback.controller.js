// Finds the payment using Daraja's CheckoutRequestID.
// If ResultCode is 0, checks the amount and records the M-Pesa receipt number.
// Publishes the job only after a successful result and matching amount.
// Marks unsuccessful payments as failed and leaves their jobs unpublished.
// Avoids processing a completed payment twice.
import Payment from "../models/payment.model.js";
import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import { queryStkPushStatus } from "../services/daraja.service.js";
import { writeAudit } from "../services/security.service.js";


export const handlePaymentCallback = async (req, res) => {
  try {
    // Extract the STK Push callback details from Daraja's request body.
    const callback = req.body?.Body?.stkCallback;

    //console.log(callback);

    // Ensure the callback contains the expected STK Push response structure.
    if (!callback) {
      return res.status(400).json({
        success: false,
        message: "Invalid M-Pesa callback payload"
      });
    }

    // Extract the transaction ID, result code, description and payment metadata.
    const {
      CheckoutRequestID,
      ResultCode,
      ResultDesc,
      CallbackMetadata
    } = callback;

    //console.log(callback);

    // Find the payment record associated with the received CheckoutRequestID.
    const payment = await Payment.findOne({
      checkoutRequestId: CheckoutRequestID
    });

    // Check whether the callback belongs to an existing payment record.
    if (!payment) {
      console.error("No payment found for checkout:", CheckoutRequestID);

      // Acknowledge receipt so Daraja does not keep retrying
      // an unknown callback indefinitely.
      return res.status(200).json({
        success: true,
        message: "Callback received"
      });
    }

    // Prevent duplicate callbacks from reprocessing a completed payment.
    if (payment.status === "success" || payment.status === "failed") {
      return res.status(200).json({
        success: true,
        message: "Callback already processed"
      });
    }

    // Store the transaction result description returned by Daraja.
    payment.resultDescription = ResultDesc || "";

    // Check whether Daraja confirmed that the payment was successful.
    if (Number(ResultCode) === 0) {
      // Extract the payment metadata items returned by Daraja.
      const metadata = CallbackMetadata?.Item || [];

      // Find the M-Pesa receipt number in the callback metadata.
      const receiptItem = metadata.find(
        (item) => item.Name === "MpesaReceiptNumber"
      );

      // Find the amount paid by the customer in the callback metadata.
      const amountItem = metadata.find(
        (item) => item.Name === "Amount"
      );

      // Convert the received payment amount into a number.
      const paidAmount = Number(amountItem?.Value);

      // Verify the callback amount matches the expected payment.
      if (paidAmount !== payment.amount) {
        payment.status = "failed";
        payment.resultDescription = "Payment amount did not match expected amount";
        await payment.save();
        if (payment.jobId) {
          await Job.findByIdAndUpdate(payment.jobId, {
            paymentStatus: "unpaid",
            isPublished: false
          });
        }

        // Acknowledge the callback after recording the amount mismatch.
        return res.status(200).json({
          success: true,
          message: "Callback received; amount mismatch recorded"
        });
      }

      let reconciled;
      try {
        reconciled = await queryStkPushStatus({
          checkoutRequestId: CheckoutRequestID
        });
      } catch (reconcileError) {
        console.error("M-Pesa reconciliation failed:", reconcileError.message);
        payment.resultDescription = "Awaiting authoritative Daraja reconciliation";
        await payment.save();
        await writeAudit({
          req,
          action: "payment.reconciliation_failed",
          targetType: "payment",
          targetId: String(payment._id),
          result: "blocked",
          details: { purpose: payment.purpose }
        });
        return res.status(200).json({
          success: true,
          message: "Callback received; reconciliation pending"
        });
      }

      if (Number(reconciled?.ResultCode) !== 0) {
        payment.status = "failed";
        payment.resultDescription =
          reconciled?.ResultDesc || "Daraja status query did not confirm success";
        await payment.save();
        if (payment.jobId) {
          await Job.findByIdAndUpdate(payment.jobId, {
            paymentStatus: "unpaid",
            isPublished: false
          });
        }
        await writeAudit({
          req,
          action: "payment.reconciliation_failed",
          targetType: "payment",
          targetId: String(payment._id),
          result: "blocked",
          details: { purpose: payment.purpose }
        });
        return res.status(200).json({
          success: true,
          message: "Callback received; payment not confirmed"
        });
      }

      // Mark the payment as successful.
      payment.status = "success";

      // Store the M-Pesa receipt number returned by Daraja.
      payment.mpesaReceiptNumber = receiptItem?.Value || null;

      // Save the updated payment details in the database.
      await payment.save();

      // Mark the job as paid and publish it after successful payment confirmation.
      if (payment.purpose === "ai_subscription" && payment.userId) {
        await User.findByIdAndUpdate(payment.userId, {
          $set: {
            "aiSubscription.status": "active",
            "aiSubscription.subscribedUntil": new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            "aiSubscription.provider": "mpesa",
            "aiSubscription.lastPaymentAt": new Date()
          }
        });
      } else if (payment.jobId) {
        await Job.findByIdAndUpdate(payment.jobId, {
          paymentStatus: "paid",
          isPublished: true
        }, {
          returnDocument: true,
          runValidators: true
        });
      }
      await writeAudit({
        req,
        action: "payment.success",
        targetType: "payment",
        targetId: String(payment._id),
        result: "success",
        details: {
          purpose: payment.purpose,
          amount: payment.amount
        }
      });
    } else {
      // Mark the payment as failed because Daraja reported an unsuccessful transaction.
      payment.status = "failed";

      // Save the failed payment details in the database.
      await payment.save();

      // Reset the job's payment status and ensure it remains unpublished.
      if (payment.jobId) {
        await Job.findByIdAndUpdate(payment.jobId, {
          paymentStatus: "unpaid",
          isPublished: false
        });
      }
    }

    // Acknowledge successful callback processing to Daraja.
    return res.status(200).json({
      success: true,
      message: "Payment callback processed"
    });
  } catch (error) {
    // Log any errors encountered while processing the M-Pesa callback.
    console.error("M-Pesa callback processing error:", error.message);

    // Return an error response if callback processing fails.
    return res.status(500).json({
      success: false,
      message: "Could not process payment callback"
    });
  }
};