import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import toast from "react-hot-toast";

const ResetPassword = () => {
    const { token } = useParams();
    const backendLink = useSelector((state) => state.prod.link);
    const navigate = useNavigate();
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        try {
            setLoading(true);
            const response = await axios.post(
                `${backendLink}/api/v1/auth/reset-password/${token}`,
                { password, confirmPassword },
                { withCredentials: true }
            );
            toast.success(response.data.message);
            navigate("/login");
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not reset password");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container py-5">
            <div className="row justify-content-center">
                <div className="col-md-7 col-lg-5">
                    <div className="card border-0 shadow-sm rounded-4">
                        <div className="card-body p-4 p-md-5">
                            <h3 className="h4 fw-bold text-center mb-2">Create a new password</h3>
                            <p className="text-muted text-center mb-4">
                                Use at least 8 characters.
                            </p>
                            <form onSubmit={submit}>
                                <label htmlFor="new-password" className="form-label">New password</label>
                                <input
                                    id="new-password"
                                    type="password"
                                    className="form-control mb-3"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    minLength={8}
                                    required
                                />
                                <label htmlFor="confirm-password" className="form-label">Confirm password</label>
                                <input
                                    id="confirm-password"
                                    type="password"
                                    className="form-control mb-4"
                                    value={confirmPassword}
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                    minLength={8}
                                    required
                                />
                                <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                                    {loading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                            Resetting password...
                                        </>
                                    ) : "Reset password"}
                                </button>
                            </form>
                            <div className="text-center mt-3">
                                <Link to="/login" className="text-decoration-none">Back to login</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ResetPassword;
