import { useState } from "react";
import toast from "react-hot-toast";
import axios from "axios";
import { useSelector } from "react-redux";
import {
    FaEnvelope,
    FaPaperPlane,
    FaClock,
    FaShieldAlt
} from "react-icons/fa";

const NAVY = "#133458";

const contactStyles = `
.contact-card { transition: transform .2s ease, box-shadow .2s ease; }
.contact-card:hover { transform: translateY(-3px); box-shadow: 0 12px 28px rgba(19,52,88,.10); }
.contact-input {
    background-color: #f7f9fc;
    border: 1px solid #e3e9f0;
    border-radius: 12px;
    padding: 0.75rem 1rem;
    transition: border-color .15s ease, box-shadow .15s ease, background-color .15s ease;
}
.contact-input:focus {
    background-color: #fff;
    border-color: #133458;
    box-shadow: 0 0 0 4px rgba(19,52,88,.10);
}
.contact-btn { background-color: #133458; border: none; border-radius: 12px; transition: background-color .15s ease, transform .15s ease; }
.contact-btn:hover:not(:disabled) { background-color: #0d2640; transform: translateY(-1px); }
.contact-btn:disabled { opacity: .7; }
`;

const Contact = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const backendLink = useSelector((state) => state.prod.link);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!name.trim() || !email.trim() || !phone.trim() || !message.trim()) {
            toast.error("Please fill in all the fields");
            return;
        }

        const messages = {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            message: message.trim()
        };

        setLoading(true);
        axios.post(
            `${backendLink}/api/v1/auth/contact`,
            messages,
            { withCredentials: true }
        )
            .then((response) => {
                toast.success(response.data.message || "Message sent successfully");
                setName("");
                setEmail("");
                setPhone("");
                setMessage("");
            })
            .catch((error) => {
                toast.error(error.response?.data?.message || "Unable to send your message");
            })
            .finally(() => setLoading(false));
    };

    const contactDetails = [
        {
            icon: <FaEnvelope />,
            title: "Email Support",
            detail: "Use the form",
            description: "Your message goes directly to the support team."
        },
        {
            icon: <FaClock />,
            title: "Response Time",
            detail: "Within 1–2 business days",
            description: "We review account and platform requests promptly."
        },
        {
            icon: <FaShieldAlt />,
            title: "Secure Requests",
            detail: "Keep passwords private",
            description: "Never send passwords or payment PINs by message."
        }
    ];

    return (
        <div style={{ backgroundColor: "#f7f9fc", minHeight: "100vh" }}>
            <style>{contactStyles}</style>

            {/* Header band */}
            <div
                style={{
                    background: `linear-gradient(135deg, ${NAVY} 0%, #1d4f85 100%)`,
                    paddingTop: "4rem",
                    paddingBottom: "9rem"
                }}
            >
                <div className="container text-center">
                    <h2 className="fw-bold text-white mb-3">
                        Let's Start a Conversation
                    </h2>
                    <p
                        className="mx-auto mb-0"
                        style={{ maxWidth: "550px", color: "rgba(255,255,255,.8)" }}
                    >
                        Have a question about SkillBridge? We are here to help
                        you connect with the right opportunities.
                    </p>
                </div>
            </div>

            {/* Content */}
            <div className="container pb-5" style={{ marginTop: "-6rem" }}>
                <div className="row g-4 align-items-stretch">

                    {/* Info cards */}
                    <div className="col-lg-5">
                        <div className="d-flex flex-column gap-3 h-100">
                            {contactDetails.map((item, index) => (
                                <div
                                    className="contact-card bg-white rounded-4 p-4 d-flex align-items-start gap-3 flex-fill"
                                    key={index}
                                    style={{
                                        border: "1px solid #e8edf3",
                                        boxShadow: "0 8px 24px rgba(19,52,88,.06)"
                                    }}
                                >
                                    <div
                                        className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                                        style={{
                                            width: "52px",
                                            height: "52px",
                                            backgroundColor: "#e6f0fa",
                                            color: NAVY,
                                            fontSize: "20px"
                                        }}
                                    >
                                        {item.icon}
                                    </div>

                                    <div>
                                        <h6 className="fw-bold mb-1" style={{ color: NAVY }}>
                                            {item.title}
                                        </h6>
                                        <p className="fw-semibold mb-1" style={{ color: NAVY }}>
                                            {item.detail}
                                        </p>
                                        <p className="text-muted small mb-0">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Form */}
                    <div className="col-lg-7">
                        <div
                            className="bg-white rounded-4 p-4 p-md-5 h-100"
                            style={{
                                border: "1px solid #e8edf3",
                                boxShadow: "0 16px 40px rgba(19, 52, 88, 0.10)"
                            }}
                        >
                            <div className="mb-4">
                                <h4 className="fw-bold mb-1" style={{ color: NAVY }}>
                                    Send Us a Message
                                </h4>
                                <p className="text-muted mb-0">
                                    Complete the form below and we will get back to you.
                                </p>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="row g-3">

                                    <div className="col-md-6">
                                        <label htmlFor="name" className="form-label fw-semibold small">
                                            Full Name
                                        </label>
                                        <input
                                            type="text"
                                            id="name"
                                            className="form-control contact-input"
                                            placeholder="Enter your full name"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="col-md-6">
                                        <label htmlFor="email" className="form-label fw-semibold small">
                                            Email Address
                                        </label>
                                        <input
                                            type="email"
                                            id="email"
                                            className="form-control contact-input"
                                            placeholder="you@example.com"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="col-12">
                                        <label htmlFor="phone" className="form-label fw-semibold small">
                                            Phone Number
                                        </label>
                                        <input
                                            type="tel"
                                            id="phone"
                                            className="form-control contact-input"
                                            placeholder="+254 7XX XXX XXX"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="col-12">
                                        <label htmlFor="message" className="form-label fw-semibold small">
                                            Your Message
                                        </label>
                                        <textarea
                                            id="message"
                                            className="form-control contact-input"
                                            rows="5"
                                            placeholder="How can we help you?"
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="col-12 mt-4">
                                        <button
                                            type="submit"
                                            className="btn contact-btn w-100 py-3 fw-semibold text-white"
                                            disabled={loading}
                                        >
                                            {loading ? (
                                                <>
                                                    <span
                                                        className="spinner-border spinner-border-sm me-2"
                                                        role="status"
                                                        aria-hidden="true"
                                                    ></span>
                                                    Sending Message...
                                                </>
                                            ) : (
                                                <>
                                                    <FaPaperPlane className="me-2" />
                                                    Send Message
                                                </>
                                            )}
                                        </button>
                                    </div>

                                </div>
                            </form>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Contact;