import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: false,
      default: null
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    purpose: {
      type: String,
      enum: ["job_posting", "ai_subscription"],
      default: "job_posting"
    },

    phoneNumber: {
      type: String,
      required: true
    },

    amount: {
      type: Number,
      required: true,
      min: 1
    },

    checkoutRequestId: {
      type: String, // Unique STK Push transaction ID returned by Daraja in the STK Push response (CheckoutRequestID).
      unique: true,
      sparse: true
    },

    merchantRequestId: {
      type: String // Merchant request ID returned by Daraja in the STK Push response (MerchantRequestID).
    },

    mpesaReceiptNumber: {
      type: String,
      default: null
    },

    status: {
      type: String,
      enum: ["pending", "success", "failed"],
      default: "pending"
    },

    resultDescription: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;