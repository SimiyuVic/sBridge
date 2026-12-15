import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    fullname: {
        type: String,
        required: true,              
        trim: true
    },
    email: {
        type: String,
        required: true,              
        trim: true,
        unique: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: true,
        unique: true
    },
    location: {
        type: String,
        trim: true
    },
    avatar: {
        type: String
    },
    bio: {
        type: String,
        trim: true,
        maxlength: 1500,
        default: ""
    },
    password: {
        type: String,
        required: true,
        trim: true,
        select: false
    },
    role: {
        type: String,
        enum: ["admin", "employer", "jobseeker"],
        default: "jobseeker"
    },
    isEmailVerified: {
        type: Boolean,
        default: false
    },
    isSuspended: {
        type: Boolean,
        default: false,
        index: true
    },
    suspendedAt: {
        type: Date,
        default: null
    },
    suspendedReason: {
        type: String,
        trim: true,
        maxlength: 500,
        default: ""
    },
    failedLoginAttempts: {
        type: Number,
        default: 0,
        select: false
    },
    lockedUntil: {
        type: Date,
        default: null,
        select: false
    },
    emailVerificationTokenHash: {
        type: String,
        select: false
    },
    emailVerificationExpires: {
        type: Date,
        select: false
    },
    passwordResetTokenHash: {
        type: String,
        select: false
    },
    passwordResetExpires: {
        type: Date,
        select: false
    },
    skills: {
        type: [{
            name: {
                type: String,
                required: true,
                trim: true,
                maxlength: 100
            }
        }],
        default: []
    },
    projects: {
        type: [{
            title: {
                type: String,
                required: true,
                trim: true,
                maxlength: 150
            },
            description: {
                type: String,
                trim: true,
                maxlength: 5000,
                default: ""
            },
            technologies: {
                type: [String],
                default: []
            },
            link: {
                type: String,
                trim: true,
                default: ""
            }
        }],
        default: []
    },
    aiSubscription: {
        type: {
            status: {
                type: String,
                enum: ["trial", "active", "expired", "cancelled"],
                default: "trial"
            },
            trialUsesRemaining: {
                type: Number,
                default: 5,
                min: 0
            },
            subscribedUntil: {
                type: Date,
                default: null
            },
            provider: {
                type: String,
                enum: ["mpesa", "manual", ""],
                default: ""
            },
            lastPaymentAt: {
                type: Date,
                default: null
            }
        },
        default: () => ({
            status: "trial",
            trialUsesRemaining: 5,
            subscribedUntil: null,
            provider: "",
            lastPaymentAt: null
        })
    }
}, { timestamps: true });

userSchema.index({
    fullname: "text",
    email: "text",
    phone: "text",
    location: "text"
});

const User = mongoose.model("User", userSchema); 

export default User;