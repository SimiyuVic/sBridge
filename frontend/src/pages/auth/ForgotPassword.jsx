import { useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { FaArrowLeft, FaEnvelope } from "react-icons/fa";

const ForgotPassword = () => {
    const backendLink = useSelector((state) => state.prod.link);
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        try {
            setLoading(true);
            const response = await axios.post(
                `${backendLink}/api/v1/auth/forgot-password`,
                { email },
                { withCredentials: true }
            );
            setSent(true);
            toast.success(response.data.message);
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not send reset email");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container py-5">
            <div className="row justify-content-center">
                <div className="col-md-7 col-lg-5">
                    <Link to="/login" className="btn btn-link px-0 text-decoration-none mb-3">
                        <FaArrowLeft className="me-2" />
                        Back to login
                    </Link>
                    <div className="card border-0 shadow-sm rounded-4">
                        <div className="card-body p-4 p-md-5">
                            <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3" style={{ width: 64, height: 64 }}>
                                <FaEnvelope size={24} />
                            </div>
                            {sent ? (
                                <div className="text-center">
                                    <h3 className="h4 fw-bold">Check your email</h3>
                                    <p className="text-muted">
                                        If an account exists for <strong>{email}</strong>, a password reset link has been sent.
                                    </p>
                                    <button type="button" className="btn btn-outline-primary" onClick={() => setSent(false)}>
                                        Use another email
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <h3 className="h4 fw-bold text-center mb-2">Forgot password?</h3>
                                    <p className="text-muted text-center mb-4">
                                        Enter your email and we will send you a reset link.
                                    </p>
                                    <form onSubmit={submit}>
                                        <label htmlFor="reset-email" className="form-label">Email address</label>
                                        <input
                                            id="reset-email"
                                            type="email"
                                            className="form-control mb-3"
                                            value={email}
                                            onChange={(event) => setEmail(event.target.value)}
                                            placeholder="you@example.com"
                                            required
                                        />
                                        <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                                            {loading ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                                    Sending link...
                                                </>
                                            ) : "Send reset link"}
                                        </button>
                                    </form>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
