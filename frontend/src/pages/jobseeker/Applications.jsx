
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { FaBriefcase, FaMapMarkerAlt, FaCalendarAlt, FaWifi, FaComment, FaRobot, FaFilePdf } from "react-icons/fa";
import { Link } from "react-router-dom";
import Pagination from "../../components/Pagination";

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
    const [coachLoadingId, setCoachLoadingId] = useState("");
    const [coachInsights, setCoachInsights] = useState({});
    const [coachError, setCoachError] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [jobSearch, setJobSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const applicationsPerPage = 8;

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

    const filteredApplications = applications.filter((application) => {
        const matchesStatus =
            statusFilter === "all" || application.status === statusFilter;
        const searchable = [
            application.job?.jobTitle,
            application.job?.companyName,
            application.job?.location
        ].filter(Boolean).join(" ").toLowerCase();
        return matchesStatus && searchable.includes(jobSearch.trim().toLowerCase());
    });
    const applicationTotalPages = Math.ceil(filteredApplications.length / applicationsPerPage);
    const paginatedApplications = filteredApplications.slice(
        (currentPage - 1) * applicationsPerPage,
        currentPage * applicationsPerPage
    );

    const coachApplication = async (applicationId) => {
        try {
            setCoachLoadingId(applicationId);
            setCoachError("");
            const response = await axios.post(
                `${backendLink}/api/v1/ai/jobseeker/applications/${applicationId}/coach`,
                {},
                { withCredentials: true }
            );
            setCoachInsights((current) => ({
                ...current,
                [applicationId]: response.data.insight
            }));
            window.dispatchEvent(new Event("aiUsageChanged"));
        } catch (analysisError) {
            setCoachError(analysisError.response?.data?.message || "Could not generate application coaching.");
        } finally {
            setCoachLoadingId("");
        }
    };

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

            {!loading && !error && applications.length > 0 && (
                <div className="card border-0 shadow-sm rounded-4 p-3 mb-3">
                    <div className="row g-2 align-items-end">
                        <div className="col-md-6">
                            <label htmlFor="application-search" className="form-label small fw-semibold">Search jobs</label>
                            <input
                                id="application-search"
                                type="search"
                                className="form-control"
                                placeholder="Job title, company, or location"
                                value={jobSearch}
                                onChange={(event) => {
                                    setJobSearch(event.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </div>
                        <div className="col-md-4">
                            <label htmlFor="application-status" className="form-label small fw-semibold">Application status</label>
                            <select
                                id="application-status"
                                className="form-select"
                                value={statusFilter}
                                onChange={(event) => {
                                    setStatusFilter(event.target.value);
                                    setCurrentPage(1);
                                }}
                            >
                                <option value="all">All statuses</option>
                                <option value="pending">Pending</option>
                                <option value="reviewed">Reviewed</option>
                                <option value="shortlisted">Shortlisted</option>
                                <option value="rejected">Rejected</option>
                                <option value="accepted">Accepted</option>
                            </select>
                        </div>
                        <div className="col-md-2">
                            <button
                                type="button"
                                className="btn btn-outline-secondary w-100"
                                onClick={() => {
                                    setStatusFilter("all");
                                    setJobSearch("");
                                }}
                            >
                                Clear
                            </button>
                        </div>
                    </div>
                </div>
            )}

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
                <>
                <div className="row g-3">
                    {filteredApplications.length === 0 && (
                        <div className="col-12">
                            <div className="card border-0 shadow-sm rounded-4 text-center p-4">
                                <h6 className="fw-bold mb-1">No applications match these filters</h6>
                                <button
                                    type="button"
                                    className="btn btn-outline-primary btn-sm mt-2"
                                    onClick={() => {
                                        setStatusFilter("all");
                                        setJobSearch("");
                                    }}
                                >
                                    Clear filters
                                </button>
                            </div>
                        </div>
                    )}
                    {paginatedApplications.map((application) => {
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
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-dark btn-sm"
                                                    onClick={() => coachApplication(application._id)}
                                                    disabled={coachLoadingId === application._id}
                                                >
                                                    <FaRobot className="me-2" />
                                                    {coachLoadingId === application._id ? "Preparing..." : "AI application coach"}
                                                </button>
                                            </div>
                                        </div>
                                        {(application.cv?.url || application.coverLetter) && (
                                            <div className="border-top mt-3 pt-3">
                                                {application.cv?.url && (
                                                    <a
                                                        href={`${backendLink}/api/v1/jobseeker/applications/${application._id}/cv`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="btn btn-outline-danger btn-sm me-2 mb-2"
                                                    >
                                                        <FaFilePdf className="me-2" />
                                                        View submitted CV
                                                    </a>
                                                )}
                                                {application.coverLetter && (
                                                    <div className="mt-2">
                                                        <small className="fw-bold d-block mb-2">Submitted cover letter</small>
                                                        <p className="small text-muted mb-0" style={{ whiteSpace: "pre-line" }}>
                                                            {application.coverLetter}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        {coachError && (
                                            <div className="alert alert-warning mt-3 mb-0 py-2 small">
                                                {coachError}
                                            </div>
                                        )}
                                        {coachInsights[application._id] && (
                                            <div className="border-top mt-3 pt-3">
                                                <div className="d-flex align-items-center gap-2 mb-2">
                                                    <FaRobot className="text-primary" />
                                                    <small className="fw-bold">Application coaching</small>
                                                    <small className="text-muted">Guidance only</small>
                                                </div>
                                                <p className="small text-muted mb-0" style={{ whiteSpace: "pre-line" }}>
                                                    {coachInsights[application._id]}
                                                </p>
                                            </div>
                                        )}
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
                <Pagination
                    currentPage={currentPage}
                    totalPages={applicationTotalPages}
                    onPageChange={(page) => setCurrentPage(page)}
                />
                </>
            )}
        </div>
    );
};

export default JobSeekerApplication;