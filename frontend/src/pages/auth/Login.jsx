
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { authActions } from "../../../store/auth";

const Login = () => {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [requiresVerification, setRequiresVerification] = useState(false);
    const [resendingVerification, setResendingVerification] = useState(false);
    const redirect = useNavigate();
    const backendLink = useSelector((state) => state.prod.link);
    const dispatch = useDispatch();

    const userLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const userData = { email, password };
            const response = await axios.post(`${backendLink}/api/v1/auth/login`, userData, {
                withCredentials: true
            });

            dispatch(authActions.login(response.data.user));
            //redirect to specific dashbaord
            switch (response.data.user.role) {
                case "admin":
                    redirect("/admin");
                    break;
                case "employer":
                    redirect("/employer");
                    break;
                case "jobseeker":
                    redirect("/job-seeker");
                    break;
                default:
                    redirect("/login");
                    break;
            }
            //console.log(response.data.user);
            toast.success(response.data.message);
        } catch (error) {
            setRequiresVerification(error.response?.status === 403);
            toast.error(error.response?.data?.message || "Could not log you in");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="container my-5">
            <div className="row justify-content-center">
                <div className="col-md-9 col-lg-8">
                    <div className="card border-0 shadow-sm overflow-hidden">
                        <div className="row g-0">

                            {/* Left Side */}
                            <div className="col-md-6 bg-primary text-white d-flex align-items-center">
                                <div className="p-4 p-lg-5">
                                    <h2 className="fw-bold mb-3">
                                        Welcome Back!
                                    </h2>

                                    <p className="mb-0">
                                        Login to your SkillBridge account and
                                        continue exploring opportunities,
                                        managing jobs, and connecting with
                                        employers.
                                    </p>
                                </div>
                            </div>

                            {/* Login Form */}
                            <div className="col-md-6 p-4 p-lg-5">
                                <div className="text-center mb-4">
                                    <h3 className="fw-bold">Login</h3>
                                    <p className="text-muted mb-0">
                                        Enter your details to continue
                                    </p>
                                </div>

                                <form onSubmit={userLogin}>
                                    <div className="mb-3">
                                        <label htmlFor="email" className="form-label">
                                            Email Address
                                        </label>

                                        <input
                                            type="email"
                                            id="email"
                                            placeholder="e.g. james@gmail.com"
                                            className="form-control"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label htmlFor="password" className="form-label">
                                            Password
                                        </label>

                                        <input
                                            type="password"
                                            id="password"
                                            placeholder="Enter your password"
                                            className="form-control"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                        />
                                    </div>

                                    <div className="text-end mb-3">
                                        <Link
                                            to="/forgot-password"
                                            className="text-decoration-none small"
                                        >
                                            Forgot Password?
                                        </Link>
                                    </div>

                                    <button
                                        type="submit"
                                        className="btn btn-primary w-100"
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                                Logging in...
                                            </>
                                        ) : "Login"}
                                    </button>

                                    {requiresVerification && (
                                        <button
                                            type="button"
                                            className="btn btn-outline-primary w-100 mt-2"
                                            disabled={resendingVerification}
                                            onClick={async () => {
                                                try {
                                                    setResendingVerification(true);
                                                    const response = await axios.post(
                                                        `${backendLink}/api/v1/auth/resend-verification`,
                                                        { email },
                                                        { withCredentials: true }
                                                    );
                                                    toast.success(response.data.message);
                                                } catch (error) {
                                                    toast.error(error.response?.data?.message || "Could not resend verification email");
                                                } finally {
                                                    setResendingVerification(false);
                                                }
                                            }}
                                        >
                                            {resendingVerification ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                                    Resending...
                                                </>
                                            ) : "Resend verification email"}
                                        </button>
                                    )}

                                    <div className="text-center mt-4">
                                        <span className="text-muted">
                                            Don't have an account?
                                        </span>

                                        <Link
                                            to="/signup"
                                            className="ms-2 text-decoration-none fw-semibold"
                                        >
                                            Register
                                        </Link>
                                    </div>
                                </form>
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;