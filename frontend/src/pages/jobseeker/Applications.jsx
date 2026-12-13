
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { FaBriefcase, FaMapMarkerAlt, FaCalendarAlt, FaWifi, FaComment } from "react-icons/fa";
import { Link } from "react-router-dom";

const statusStyles = {
    pending: "bg-warning bg-opacity-10 text-warning",
    reviewed: "bg-info bg-opacity-10 text-info",
    shortlisted: "bg-primary bg-opacity-10 text-primary",
    rejected: "bg-danger bg-opacity-10 text-danger",
    accepted: "bg-success bg-opacity-10 text-success"
};

const JobSeekerApplication = () => {
    const backendLink = useSelector((state) => state.prod.link);
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchApplications = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await axios.get(
                `${backendLink}/api/v1/jobseeker/applications`,
                { withCredentials: true }
            );
            setApplications(response.data.applications || []);
        } catch (fetchError) {
            setError(fetchError.response?.data?.message || "Could not load your applications.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApplications();
    }, [backendLink]);

    return (
        <div className="p-3 p-md-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h3 className="fw-bold mb-1">My Applications</h3>
                    <p className="text-muted mb-0">
                        Track the jobs you have applied for and their current status.
                    </p>
                </div>
                {!loading && !error && (
                    <span className="badge bg-primary px-3 py-2">
                        {applications.length} application{applications.length === 1 ? "" : "s"}
                    </span>
                )}
            </div>

            {loading ? (
                <div className="card border-0 shadow-sm rounded-4 p-4">
                    <div className="d-flex align-items-center gap-3">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading applications...</span>
                        </div>
                        <div>
                            <h6 className="fw-semibold mb-1">Loading your applications</h6>
                            <p className="text-muted small mb-0">Please wait while we get the latest updates.</p>
                        </div>
                    </div>
                </div>
            ) : error ? (
                <div className="card border-0 shadow-sm rounded-4 text-center p-4 p-md-5">
                    <FaWifi className="text-danger fs-2 mb-3" />
                    <h5 className="fw-bold">Applications could not be loaded</h5>
                    <p className="text-muted mb-3">{error}</p>
                    <button type="button" className="btn btn-primary" onClick={fetchApplications}>
                        Try again
                    </button>
                </div>
            ) : applications.length === 0 ? (
                <div className="card border-0 shadow-sm rounded-4 text-center p-4 p-md-5">
                    <FaBriefcase className="text-primary fs-1 mb-3" />
                    <h5 className="fw-bold">No applications yet</h5>
                    <p className="text-muted mb-3">
                        Jobs you apply for will appear here.
                    </p>
                    <Link to="/all-jobs" className="btn btn-primary">
                        Browse jobs
                    </Link>
                </div>
            ) : (
                <div className="row g-3">
                    {applications.map((application) => {
                        const job = application.job;
                        if (!job) return null;

                        return (
                            <div className="col-12" key={application._id}>
                                <div className="card border-0 shadow-sm rounded-4">
                                    <div className="card-body p-4">
                                        <div className="d-flex flex-column flex-md-row justify-content-between gap-3">
                                            <div>
                                                <h5 className="fw-bold mb-1">{job.jobTitle}</h5>
                                                <p className="text-primary fw-semibold mb-2">{job.companyName}</p>
                                                <div className="d-flex flex-wrap gap-3 text-muted small">
                                                    <span><FaMapMarkerAlt className="me-1" />{job.location}</span>
                                                    <span><FaCalendarAlt className="me-1" />Applied {new Date(application.createdAt).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                            <div className="d-flex flex-column align-items-md-end gap-2">
                                                <span className={`badge px-3 py-2 text-capitalize ${statusStyles[application.status] || statusStyles.pending}`}>
                                                    {application.status}
                                                </span>
                                                <Link
                                                    to={`/job-seeker/messages/${application._id}`}
                                                    className="btn btn-outline-primary btn-sm"
                                                >
                                                    <FaComment className="me-2" />
                                                    Message employer
                                                </Link>
                                            </div>
                                        </div>
                                        {application.statusHistory?.length > 0 && (
                                            <div className="border-top mt-3 pt-3">
                                                <small className="fw-semibold d-block mb-2">Status history</small>
                                                <div className="d-flex flex-wrap gap-2">
                                                    {application.statusHistory.map((history, index) => (
                                                        <span className="badge bg-light text-dark border" key={`${history.status}-${history.changedAt}-${index}`}>
                                                            {history.status}
                                                            {" · "}
                                                            {new Date(history.changedAt).toLocaleDateString()}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default JobSeekerApplication;