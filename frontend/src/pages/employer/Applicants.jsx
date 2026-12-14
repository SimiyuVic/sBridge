
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { Link } from "react-router-dom";
import { FaUsers, FaBriefcase, FaEnvelope, FaPhone, FaMapMarkerAlt, FaWifi, FaEye, FaExternalLinkAlt, FaTimes, FaComment, FaRobot, FaFilePdf } from "react-icons/fa";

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
                                            )}
                                        </section>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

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
                <div className="row g-3">
                    {applications.map((application) => {
                        const applicant = application.applicant;
                        const job = application.job;
                        if (!applicant || !job) return null;

                        return (
                            <div className="col-12" key={application._id}>
                                <div className="card border-0 shadow-sm rounded-4">
                                    <div className="card-body p-4">
                                        <div className="d-flex flex-column flex-lg-row justify-content-between gap-3">
                                            <div>
                                                <h5 className="fw-bold mb-1">{applicant.fullname}</h5>
                                                <div className="text-primary fw-semibold mb-2">
                                                    <FaBriefcase className="me-2" />
                                                    {job.jobTitle}
                                                </div>
                                                <div className="d-flex flex-wrap gap-3 text-muted small">
                                                    {applicant.email && (
                                                        <span><FaEnvelope className="me-1" />{applicant.email}</span>
                                                    )}
                                                    {applicant.phone && (
                                                        <span><FaPhone className="me-1" />{applicant.phone}</span>
                                                    )}
                                                    {(applicant.location || job.location) && (
                                                        <span><FaMapMarkerAlt className="me-1" />{applicant.location || job.location}</span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="d-flex align-items-lg-start flex-column align-items-start gap-2">
                                                <span className={`badge px-3 py-2 text-capitalize ${statusStyles[application.status] || statusStyles.pending}`}>
                                                    {application.status}
                                                </span>
                                                {application.preApplicationInsight?.qualificationScore != null && (
                                                    <span className="badge bg-primary bg-opacity-10 text-primary border px-3 py-2">
                                                        {application.preApplicationInsight.qualificationScore}% pre-apply fit
                                                    </span>
                                                )}
                                                <small className="text-muted">
                                                    Applied {new Date(application.createdAt).toLocaleDateString()}
                                                </small>
                                                <select
                                                    className="form-select form-select-sm mt-1"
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
                                                    className="btn btn-primary btn-sm mt-1"
                                                    onClick={() => viewProfile(applicant._id)}
                                                >
                                                    <FaEye className="me-2" />
                                                    View profile
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-dark btn-sm mt-1"
                                                    onClick={() => analyzeApplicant(application._id)}
                                                    disabled={aiLoadingId === application._id}
                                                >
                                                    <FaRobot className="me-2" />
                                                    {aiLoadingId === application._id ? "Analyzing..." : "AI review"}
                                                </button>
                                                <Link
                                                    to={`/employer/messages/${application._id}`}
                                                    className="btn btn-outline-primary btn-sm mt-1"
                                                >
                                                    <FaComment className="me-2" />
                                                    Message
                                                </Link>
                                            </div>
                                        </div>
                                        {(application.cv?.url || application.coverLetter) && (
                                            <div className="border-top mt-3 pt-3">
                                                {application.cv?.url && (
                                                    <a
                                                        href={application.cv.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="btn btn-outline-danger btn-sm me-2 mb-2"
                                                    >
                                                        <FaFilePdf className="me-2" />
                                                        Open CV
                                                    </a>
                                                )}
                                                {application.coverLetter && (
                                                    <div className="mt-2">
                                                        <small className="fw-bold d-block mb-2">Cover letter</small>
                                                        <p className="small text-muted mb-0" style={{ whiteSpace: "pre-line" }}>
                                                            {application.coverLetter}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        {aiError && (
                                            <div className="alert alert-warning mt-3 mb-0 py-2 small">
                                                {aiError}
                                            </div>
                                        )}
                                        {aiInsights[application._id] && (
                                            <div className="border-top mt-3 pt-3">
                                                <div className="d-flex align-items-center gap-2 mb-2">
                                                    <FaRobot className="text-primary" />
                                                    <small className="fw-bold">AI applicant review</small>
                                                    <small className="text-muted">Guidance only</small>
                                                </div>
                                                {typeof aiInsights[application._id] === "object" ? (
                                                    <>
                                                        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                                                            <span className="badge bg-primary px-3 py-2">
                                                                {aiInsights[application._id].qualificationScore}% match
                                                            </span>
                                                            <span className="badge bg-light text-dark border text-capitalize">
                                                                {aiInsights[application._id].qualification} fit
                                                            </span>
                                                            {aiInsights[application._id].interviewRecommendation && (
                                                                <span className="badge bg-success bg-opacity-10 text-success">
                                                                    {aiInsights[application._id].interviewRecommendation.replaceAll("_", " ")}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {aiInsights[application._id].summary && (
                                                            <p className="small text-muted mb-3">
                                                                {aiInsights[application._id].summary}
                                                            </p>
                                                        )}
                                                        {aiInsights[application._id].matchedKeywords?.length > 0 && (
                                                            <div className="mb-3">
                                                                <small className="fw-bold d-block mb-2">Matched keywords</small>
                                                                <div className="d-flex flex-wrap gap-1">
                                                                    {aiInsights[application._id].matchedKeywords.map((keyword) => (
                                                                        <span className="badge bg-success bg-opacity-10 text-success border" key={keyword}>
                                                                            {keyword}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                        {aiInsights[application._id].missingKeywords?.length > 0 && (
                                                            <div className="mb-3">
                                                                <small className="fw-bold d-block mb-2">Gaps or unclear areas</small>
                                                                <div className="d-flex flex-wrap gap-1">
                                                                    {aiInsights[application._id].missingKeywords.map((keyword) => (
                                                                        <span className="badge bg-warning bg-opacity-10 text-dark border" key={keyword}>
                                                                            {keyword}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                        {aiInsights[application._id].interviewQuestions?.length > 0 && (
                                                            <div>
                                                                <small className="fw-bold d-block mb-2">Interview questions</small>
                                                                <ul className="small text-muted mb-0">
                                                                    {aiInsights[application._id].interviewQuestions.map((question, index) => (
                                                                        <li key={`${question}-${index}`}>{question}</li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        )}
                                                    </>
                                                ) : (
                                                    <p className="small text-muted mb-0" style={{ whiteSpace: "pre-line" }}>
                                                        {aiInsights[application._id]}
                                                    </p>
                                                )}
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

export default Applicants;