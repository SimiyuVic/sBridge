import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { FaCheckCircle, FaTimesCircle } from "react-icons/fa";

const VerifyEmail = () => {
    const { token } = useParams();
    const backendLink = useSelector((state) => state.prod.link);
    const [status, setStatus] = useState("loading");
    const [message, setMessage] = useState("Verifying your email...");

    useEffect(() => {
        let active = true;
        let requestStarted = false;

        const verify = async () => {
            if (requestStarted) return;
            requestStarted = true;
            try {
                const response = await axios.get(
                    `${backendLink}/api/v1/auth/verify-email/${token}`,
                    { withCredentials: true }
                );
                if (active) {
                    setStatus("success");
                    setMessage(response.data.message);
                }
            } catch (error) {
                if (active) {
                    setStatus("error");
                    setMessage(error.response?.data?.message || "Could not verify your email");
                }
            }
        };

        verify();
        return () => {
            active = false;
        };
    }, [backendLink, token]);

    return (
        <div className="container py-5">
            <div className="row justify-content-center">
                <div className="col-md-7 col-lg-5">
                    <div className="card border-0 shadow-sm rounded-4 text-center">
                        <div className="card-body p-4 p-md-5">
                            {status === "loading" ? (
                                <div className="spinner-border text-primary mb-3" role="status">
                                    <span className="visually-hidden">Verifying...</span>
                                </div>
                            ) : status === "success" ? (
                                <FaCheckCircle className="text-success fs-1 mb-3" />
                            ) : (
                                <FaTimesCircle className="text-danger fs-1 mb-3" />
                            )}
                            <h3 className="h4 fw-bold mb-2">
                                {status === "success" ? "Email verified" : status === "error" ? "Verification failed" : "Please wait"}
                            </h3>
                            <p className="text-muted mb-4">{message}</p>
                            <Link to="/login" className="btn btn-primary px-4">Go to login</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VerifyEmail;
