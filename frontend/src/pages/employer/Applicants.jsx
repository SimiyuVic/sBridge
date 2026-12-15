
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { Link } from "react-router-dom";
import { FaUsers, FaBriefcase, FaEnvelope, FaPhone, FaMapMarkerAlt, FaWifi, FaEye, FaExternalLinkAlt, FaTimes, FaComment, FaRobot, FaFilePdf } from "react-icons/fa";
import Pagination from "../../components/Pagination";

const statusStyles = {
    pending: "bg-warning bg-opacity-10 text-warning",
    reviewed: "bg-info bg-opacity-10 text-info",
    shortlisted: "bg-primary bg-opacity-10 text-primary",
    rejected: "bg-danger bg-opacity-10 text-danger",
    accepted: "bg-success bg-opacity-10 text-success"
};

const Applicants = () => {
    const backendLink = useSelector((state) => state.prod.link);
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedProfile, setSelectedProfile] = useState(null);
    const [profileLoading, setProfileLoading] = useState(false);
    const [profileError, setProfileError] = useState("");
    const [updatingStatusId, setUpdatingStatusId] = useState("");
    const [aiLoadingId, setAiLoadingId] = useState("");
    const [aiInsights, setAiInsights] = useState({});
    const [aiError, setAiError] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [applicantSearch, setApplicantSearch] = useState("");
    const [jobFilter, setJobFilter] = useState("all");
    const [todayOnly, setTodayOnly] = useState(false);
    const [selectedApplication, setSelectedApplication] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const applicantsPerPage = 8;

    const fetchApplicants = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await axios.get(
                `${backendLink}/api/v1/employer/applicants`,
                { withCredentials: true }
            );
            setApplications(response.data.applications || []);
        } catch (fetchError) {
            setError(fetchError.response?.data?.message || "Could not load applicants.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApplicants();
    }, [backendLink]);

    const isToday = (dateValue) => {
        const date = new Date(dateValue);
        const today = new Date();
        return !Number.isNaN(date.getTime())
            && date.getFullYear() === today.getFullYear()
            && date.getMonth() === today.getMonth()
            && date.getDate() === today.getDate();
    };

    const todayCount = applications.filter((application) => isToday(application.createdAt)).length;
    const uniqueJobs = [...new Map(applications
        .filter((application) => application.job)
        .map((application) => [application.job._id, application.job]))
        .values()];
    const filteredApplications = applications.filter((application) => {
        const matchesStatus = statusFilter === "all" || application.status === statusFilter;
        const matchesJob = jobFilter === "all" || application.job?._id === jobFilter;
        const matchesToday = !todayOnly || isToday(application.createdAt);
        const searchable = [
            application.applicant?.fullname,
            application.applicant?.email,
            application.job?.jobTitle
        ].filter(Boolean).join(" ").toLowerCase();
        return matchesStatus
            && matchesJob
            && matchesToday
            && searchable.includes(applicantSearch.trim().toLowerCase());
    });
    const applicantTotalPages = Math.ceil(filteredApplications.length / applicantsPerPage);
    const paginatedApplications = filteredApplications.slice(
        (currentPage - 1) * applicantsPerPage,
        currentPage * applicantsPerPage
    );

    const viewProfile = async (applicantId) => {
        try {
            setSelectedProfile({});
            setProfileLoading(true);
            setProfileError("");
            const response = await axios.get(
                `${backendLink}/api/v1/employer/applicant/${applicantId}/profile`,
                { withCredentials: true }
            );
            setSelectedProfile(response.data.profile);
        } catch (fetchError) {
            setProfileError(fetchError.response?.data?.message || "Could not load this applicant profile.");
        } finally {
            setProfileLoading(false);
        }
    };

    const closeProfile = () => {
        setSelectedProfile(null);
        setProfileError("");
    };

    const updateStatus = async (applicationId, status) => {
        try {
            setUpdatingStatusId(applicationId);
            const response = await axios.patch(
                `${backendLink}/api/v1/employer/applications/${applicationId}/status`,
                { status },
                { withCredentials: true }
            );
            setApplications((current) =>
                current.map((application) =>
                    application._id === applicationId
                        ? {
                            ...application,
                            status: response.data.application.status,
                            statusHistory: response.data.application.statusHistory
                        }
                        : application
                )
            );
        } catch (updateError) {
            setError(updateError.response?.data?.message || "Could not update application status.");
        } finally {
            setUpdatingStatusId("");
        }
    };

    const analyzeApplicant = async (applicationId) => {
        try {
            setAiLoadingId(applicationId);
            setAiError("");
            const response = await axios.post(
                `${backendLink}/api/v1/ai/employer/applications/${applicationId}/analyze`,
                {},
                { withCredentials: true }
            );
            setAiInsights((current) => ({
                ...current,
                [applicationId]: response.data.insight
            }));
            window.dispatchEvent(new Event("aiUsageChanged"));
        } catch (analysisError) {
            setAiError(analysisError.response?.data?.message || "Could not generate the applicant insight.");
        } finally {
            setAiLoadingId("");
        }
    };

    return (
        <div className="p-3 p-md-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h3 className="fw-bold mb-1">Applicants</h3>
                    <p className="text-muted mb-0">
                        Review candidates who have applied for your jobs.
                    </p>
                </div>
                {!loading && !error && (
                    <span className="badge bg-primary px-3 py-2">
                        {applications.length} applicant{applications.length === 1 ? "" : "s"}
                    </span>
                )}
            </div>

            {!loading && !error && applications.length > 0 && (
                <div className="card border-0 shadow-sm rounded-4 p-3 mb-3">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                        <span className="badge bg-success bg-opacity-10 text-success px-3 py-2">
                            {todayCount} application{todayCount === 1 ? "" : "s"} received today
                        </span>
                        <span className="text-muted small">
                            Showing {filteredApplications.length} of {applications.length}
                        </span>
                    </div>
                    <div className="row g-2">
                        <div className="col-md-4">
                            <label htmlFor="applicant-search" className="form-label small fw-semibold">Search applicants</label>
                            <input
                                id="applicant-search"
                                type="search"
                                className="form-control"
                                placeholder="Name, email, or job"
                                value={applicantSearch}
                                onChange={(event) => {
                                    setApplicantSearch(event.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </div>
                        <div className="col-md-3">
                            <label htmlFor="applicant-status" className="form-label small fw-semibold">Status</label>
                            <select
                                id="applicant-status"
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
                        <div className="col-md-3">
                            <label htmlFor="applicant-job" className="form-label small fw-semibold">Job</label>
                            <select
                                id="applicant-job"
                                className="form-select"
                                value={jobFilter}
                                onChange={(event) => {
                                    setJobFilter(event.target.value);
                                    setCurrentPage(1);
                                }}
                            >
                                <option value="all">All jobs</option>
                                {uniqueJobs.map((job) => (
                                    <option value={job._id} key={job._id}>{job.jobTitle}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-md-2 d-flex align-items-end">
                            <button
                                type="button"
                                className={`btn w-100 ${todayOnly ? "btn-primary" : "btn-outline-primary"}`}
                                onClick={() => setTodayOnly((current) => !current)}
                            >
                                Today
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {selectedProfile !== null && (
                    <div
                        className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
                        style={{ background: "rgba(15, 23, 42, 0.55)", zIndex: 1055 }}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Applicant profile"
                        onClick={closeProfile}
                    >
                        <div
                            className="card border-0 shadow-lg rounded-4 w-100"
                            style={{ maxWidth: 760, maxHeight: "90vh", overflowY: "auto" }}
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center p-4 pb-2">
                                <h5 className="fw-bold mb-0">Applicant profile</h5>
                                <button type="button" className="btn btn-light rounded-circle" onClick={closeProfile} aria-label="Close profile">
                                    <FaTimes />
                                </button>
                            </div>
                            <div className="card-body p-4">
                                {profileLoading ? (
                                    <div className="d-flex align-items-center justify-content-center gap-3 py-5">
                                        <div className="spinner-border text-primary" role="status">
                                            <span className="visually-hidden">Loading profile...</span>
                                        </div>
                                        <span className="fw-semibold">Loading applicant profile...</span>
                                    </div>
                                ) : profileError ? (
                                    <div className="text-center py-4">
                                        <FaWifi className="text-danger fs-3 mb-3" />
                                        <p className="text-muted mb-0">{profileError}</p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="border-bottom pb-4 mb-4">
                                            <h4 className="fw-bold mb-2">{selectedProfile.fullname}</h4>
                                            <div className="d-flex flex-wrap gap-3 text-muted small">
                                                {selectedProfile.email && <span><FaEnvelope className="me-1" />{selectedProfile.email}</span>}
                                                {selectedProfile.phone && <span><FaPhone className="me-1" />{selectedProfile.phone}</span>}
                                                {selectedProfile.location && <span><FaMapMarkerAlt className="me-1" />{selectedProfile.location}</span>}
                                            </div>
                                            {selectedProfile.bio && (
                                                <p className="text-muted mt-3 mb-0" style={{ whiteSpace: "pre-line" }}>
                                                    {selectedProfile.bio}
                                                </p>
                                            )}
                                        </div>

                                        <section className="mb-4">
                                            <h6 className="fw-bold mb-3">Skills</h6>
                                            {!selectedProfile.skills?.length ? (
                                                <p className="text-muted small mb-0">This applicant has not added skills yet.</p>
                                            ) : (
                                                <div className="d-flex flex-wrap gap-2">
                                                    {selectedProfile.skills.map((skill, index) => (
                                                        <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-2" key={skill._id || `${skill.name}-${index}`}>
                                                            {skill.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </section>

                                        <section>
                                            <h6 className="fw-bold mb-3">Projects</h6>
                                            {!selectedProfile.projects?.length ? (
                                                <p className="text-muted small mb-0">This applicant has not added projects yet.</p>
                                            ) : (
                                                <>
                                                <div className="row g-3">
                                                    {selectedProfile.projects.map((item, index) => (
                                                        <div className="col-md-6" key={item._id || `${item.title}-${index}`}>
                                                            <div className="border rounded-4 p-3 h-100">
                                                                <h6 className="fw-bold mb-2">{item.title}</h6>
                                                                {item.description && <p className="text-muted small mb-2">{item.description}</p>}
                                                                {item.technologies?.length > 0 && (
                                                                    <div className="d-flex flex-wrap gap-1 mb-2">
                                                                        {item.technologies.map((technology) => (
                                                                            <span className="badge bg-light text-dark border" key={technology}>{technology}</span>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                                {item.link && (
                                                                    <a
                                                                        href={item.link}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="btn btn-sm btn-outline-primary"
                                                                    >
                                                                        <FaExternalLinkAlt className="me-2" />
                                                                        View project
                                                                    </a>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                                </>
                                            )}
                                        </section>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}

            {selectedApplication && (
                <div
                    className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
                    style={{ background: "rgba(15, 23, 42, 0.55)", zIndex: 1060 }}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Applicant details"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSelectedApplication(null);
                    }}
                >
                    <div
                        className="card border-0 shadow-lg rounded-4 w-100"
                        style={{ maxWidth: 820, maxHeight: "92vh", overflowY: "auto" }}
                    >
                        <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center p-4 pb-2">
                            <div>
                                <h5 className="fw-bold mb-1">
                                    {selectedApplication.applicant?.fullname || "Applicant"}
                                </h5>
                                <small className="text-primary fw-semibold">
                                    {selectedApplication.job?.jobTitle}
                                </small>
                            </div>
                            <button
                                type="button"
                                className="btn btn-light rounded-circle"
                                onClick={() => setSelectedApplication(null)}
                                aria-label="Close applicant details"
                            >
                                <FaTimes />
                            </button>
                        </div>
                        <div className="card-body p-4">
                            <div className="d-flex flex-wrap gap-2 mb-3">
                                <span className={`badge text-capitalize ${statusStyles[selectedApplication.status] || statusStyles.pending}`}>
                                    {selectedApplication.status}
                                </span>
                                {selectedApplication.preApplicationInsight?.qualificationScore != null && (
                                    <span className="badge bg-primary bg-opacity-10 text-primary border">
                                        {selectedApplication.preApplicationInsight.qualificationScore}% pre-apply fit
                                    </span>
                                )}
                                {aiInsights[selectedApplication._id]?.qualificationScore != null && (
                                    <span className="badge bg-success bg-opacity-10 text-success border">
                                        {aiInsights[selectedApplication._id].qualificationScore}% AI match
                                    </span>
                                )}
                            </div>

                            <div className="d-flex flex-wrap gap-2 mb-4">
                                <button
                                    type="button"
                                    className="btn btn-outline-primary btn-sm"
                                    onClick={() => viewProfile(selectedApplication.applicant._id)}
                                >
                                    <FaEye className="me-2" />
                                    View profile
                                </button>
                                {selectedApplication.cv?.url && (
                                    <a
                                        href={`${backendLink}/api/v1/employer/applications/${selectedApplication._id}/cv`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="btn btn-outline-danger btn-sm"
                                    >
                                        <FaFilePdf className="me-2" />
                                        Open CV
                                    </a>
                                )}
                                <button
                                    type="button"
                                    className="btn btn-outline-dark btn-sm"
                                    onClick={() => analyzeApplicant(selectedApplication._id)}
                                    disabled={aiLoadingId === selectedApplication._id}
                                >
                                    <FaRobot className="me-2" />
                                    {aiLoadingId === selectedApplication._id ? "Analyzing..." : "Run AI review"}
                                </button>
                                <Link
                                    to={`/employer/messages/${selectedApplication._id}`}
                                    className="btn btn-outline-primary btn-sm"
                                >
                                    <FaComment className="me-2" />
                                    Message
                                </Link>
                            </div>

                            {selectedApplication.coverLetter && (
                                <section className="border rounded-4 p-3 mb-3">
                                    <h6 className="fw-bold mb-2">Cover letter</h6>
                                    <p className="small text-muted mb-0" style={{ whiteSpace: "pre-line" }}>
                                        {selectedApplication.coverLetter}
                                    </p>
                                </section>
                            )}

                            {aiError && (
                                <div className="alert alert-warning py-2 small">{aiError}</div>
                            )}

                            {aiInsights[selectedApplication._id] && (
                                <section className="border rounded-4 p-3">
                                    <h6 className="fw-bold mb-3">
                                        <FaRobot className="text-primary me-2" />
                                        AI applicant review
                                    </h6>
                                    {typeof aiInsights[selectedApplication._id] === "object" ? (
                                        <>
                                            {aiInsights[selectedApplication._id].summary && (
                                                <p className="small text-muted mb-3">
                                                    {aiInsights[selectedApplication._id].summary}
                                                </p>
                                            )}
                                            {aiInsights[selectedApplication._id].matchedKeywords?.length > 0 && (
                                                <div className="mb-3">
                                                    <small className="fw-bold d-block mb-2">Matched keywords</small>
                                                    <div className="d-flex flex-wrap gap-1">
                                                        {aiInsights[selectedApplication._id].matchedKeywords.map((keyword) => (
                                                            <span className="badge bg-success bg-opacity-10 text-success border" key={keyword}>
                                                                {keyword}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {aiInsights[selectedApplication._id].missingKeywords?.length > 0 && (
                                                <div className="mb-3">
                                                    <small className="fw-bold d-block mb-2">Gaps or unclear areas</small>
                                                    <div className="d-flex flex-wrap gap-1">
                                                        {aiInsights[selectedApplication._id].missingKeywords.map((keyword) => (
                                                            <span className="badge bg-warning bg-opacity-10 text-dark border" key={keyword}>
                                                                {keyword}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {aiInsights[selectedApplication._id].interviewQuestions?.length > 0 && (
                                                <div>
                                                    <small className="fw-bold d-block mb-2">Interview questions</small>
                                                    <ul className="small text-muted mb-0">
                                                        {aiInsights[selectedApplication._id].interviewQuestions.map((question, index) => (
                                                            <li key={`${question}-${index}`}>{question}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <p className="small text-muted mb-0" style={{ whiteSpace: "pre-line" }}>
                                            {aiInsights[selectedApplication._id]}
                                        </p>
                                    )}
                                </section>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {loading ? (
                <div className="card border-0 shadow-sm rounded-4 p-4">
                    <div className="d-flex align-items-center gap-3">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading applicants...</span>
                        </div>
                        <div>
                            <h6 className="fw-semibold mb-1">Loading applicants</h6>
                            <p className="text-muted small mb-0">Please wait while we collect candidate details.</p>
                        </div>
                    </div>
                </div>
            ) : error ? (
                <div className="card border-0 shadow-sm rounded-4 text-center p-4 p-md-5">
                    <FaWifi className="text-danger fs-2 mb-3" />
                    <h5 className="fw-bold">Applicants could not be loaded</h5>
                    <p className="text-muted mb-3">{error}</p>
                    <button type="button" className="btn btn-primary" onClick={fetchApplicants}>
                        Try again
                    </button>
                </div>
            ) : applications.length === 0 ? (
                <div className="card border-0 shadow-sm rounded-4 text-center p-4 p-md-5">
                    <FaUsers className="text-primary fs-1 mb-3" />
                    <h5 className="fw-bold">No applications to display yet</h5>
                    <p className="text-muted mb-0">
                        Candidates who apply for your posted jobs will appear here.
                    </p>
                </div>
            ) : (
                <>
                <div className="row g-3">
                    {filteredApplications.length === 0 && (
                        <div className="col-12">
                            <div className="card border-0 shadow-sm rounded-4 text-center p-4">
                                <h6 className="fw-bold mb-2">No applicants match these filters</h6>
                                <button
                                    type="button"
                                    className="btn btn-outline-primary btn-sm"
                                    onClick={() => {
                                        setStatusFilter("all");
                                        setApplicantSearch("");
                                        setJobFilter("all");
                                        setTodayOnly(false);
                                    }}
                                >
                                    Clear filters
                                </button>
                            </div>
                        </div>
                    )}
                    {paginatedApplications.map((application) => {
                        const applicant = application.applicant;
                        const job = application.job;
                        if (!applicant || !job) return null;

                        return (
                            <div className="col-12" key={application._id}>
                                <div className="card border-0 shadow-sm rounded-4">
                                    <div className="card-body p-3">
                                        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                                            <div className="min-w-0">
                                                <h6 className="fw-bold mb-1 text-truncate">{applicant.fullname}</h6>
                                                <div className="text-primary small fw-semibold text-truncate">
                                                    <FaBriefcase className="me-1" />
                                                    {job.jobTitle}
                                                </div>
                                                <small className="text-muted">
                                                    Applied {new Date(application.createdAt).toLocaleDateString()}
                                                </small>
                                            </div>
                                            <div className="d-flex flex-wrap align-items-center gap-2">
                                                <span className={`badge text-capitalize ${statusStyles[application.status] || statusStyles.pending}`}>
                                                    {application.status}
                                                </span>
                                                {application.preApplicationInsight?.qualificationScore != null && (
                                                    <span className="badge bg-primary bg-opacity-10 text-primary border">
                                                        {application.preApplicationInsight.qualificationScore}% fit
                                                    </span>
                                                )}
                                                <select
                                                    className="form-select form-select-sm"
                                                    style={{ width: 145 }}
                                                    value={application.status}
                                                    disabled={updatingStatusId === application._id}
                                                    aria-label={`Update status for ${applicant.fullname}`}
                                                    onChange={(event) => updateStatus(application._id, event.target.value)}
                                                >
                                                    <option value="pending">Pending</option>
                                                    <option value="reviewed">Reviewed</option>
                                                    <option value="shortlisted">Shortlisted</option>
                                                    <option value="rejected">Rejected</option>
                                                    <option value="accepted">Accepted</option>
                                                </select>
                                                <button
                                                    type="button"
                                                    className="btn btn-primary btn-sm"
                                                    onClick={() => setSelectedApplication(application)}
                                                >
                                                    <FaEye className="me-2" />
                                                    View details
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
                <Pagination
                    currentPage={currentPage}
                    totalPages={applicantTotalPages}
                    onPageChange={(page) => setCurrentPage(page)}
                />
                </>
            )}
        </div>
    );
};

export default Applicants;
