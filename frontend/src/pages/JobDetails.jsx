import { Link, useParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useState, useEffect } from "react";
import {
    FaArrowLeft,
    FaBuilding,
    FaCalendarAlt,
    FaCheckCircle,
    FaClock,
    FaMapMarkerAlt,
    FaBriefcase,
    FaWifi,
    FaRobot,
    FaFilePdf,
    FaTimes,
    FaExternalLinkAlt,
    FaInfoCircle
} from "react-icons/fa";

const EXTERNAL_JOB_DISCLAIMER =
    "SkillBridge only checks how well your skills and projects match this job. " +
    "We do not receive your application or decide who gets hired.";

const JobDetails = () => {
    const { id } = useParams();

    const [loading, setLoading] = useState(true);
    const [job, setJob] = useState(null);
    const [error, setError] = useState("");

    const [applying, setApplying] = useState(false);
    const [hasApplied, setHasApplied] = useState(false);

    const [applicationOpen, setApplicationOpen] = useState(false);
    const [coverLetter, setCoverLetter] = useState("");
    const [cvFile, setCvFile] = useState(null);

    const [preApplyLoading, setPreApplyLoading] = useState(false);
    const [preApplyInsight, setPreApplyInsight] = useState(null);
    const [preApplyError, setPreApplyError] = useState("");

    const backendLink = useSelector((state) => state.prod.link);
    const status = useSelector((state) => state.auth.isLoggedIn);
    const user = useSelector((state) => state.auth.user);

    const userRole = typeof user === "string" ? user : user?.role;
    const isJobSeeker = Boolean(status && userRole === "jobseeker");

    // Support the explicit jobSource flag and the scraped-job fields.
    const isScrapedJob = Boolean(
        job?.jobSource === "scraped" ||
        (job?.source && job?.sourceUrl)
    );

    const requiredSkills = job?.requiredSkills || job?.skills || [];

    // Validate external URLs before opening them.
    const getValidExternalUrl = (url) => {
        if (!url || typeof url !== "string") return null;

        try {
            const parsedUrl = new URL(url.trim());

            if (!["http:", "https:"].includes(parsedUrl.protocol)) {
                return null;
            }

            return parsedUrl.href;
        } catch {
            return null;
        }
    };

    const applicationUrl = getValidExternalUrl(job?.applicationUrl);

    // Fetch job details.
    useEffect(() => {
        let isMounted = true;

        const fetchJobDetails = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await axios.get(
                    `${backendLink}/api/v1/auth/job-details/${id}`,
                    { withCredentials: true }
                );

                if (isMounted) {
                    setJob(response?.data?.jobDetails || null);
                }
            } catch (fetchError) {
                if (isMounted) {
                    setError(
                        fetchError.response?.data?.message ||
                        "We could not load this job right now. Please try again."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchJobDetails();

        return () => {
            isMounted = false;
        };
    }, [backendLink, id]);

    // Check previous applications only for SkillBridge jobs.
    useEffect(() => {
        if (!isJobSeeker || !id || isScrapedJob) {
            setHasApplied(false);
            return;
        }

        let isMounted = true;

        axios.get(`${backendLink}/api/v1/jobseeker/applications`, {
            withCredentials: true
        })
            .then((response) => {
                if (!isMounted) return;

                const applications = response.data.applications || [];

                setHasApplied(
                    applications.some(
                        (application) => application.job?._id === id
                    )
                );
            })
            .catch(() => {
                if (isMounted) setHasApplied(false);
            });

        return () => {
            isMounted = false;
        };
    }, [backendLink, id, isJobSeeker, isScrapedJob]);

    // Deadline information.
    const getDeadlineLabel = () => {
        if (!job?.deadline) return "Deadline not specified";

        const deadlineDate = new Date(job.deadline);

        if (Number.isNaN(deadlineDate.getTime())) {
            return "Deadline unavailable";
        }

        const now = new Date();

        const startOfToday = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );

        const startOfDeadline = new Date(
            deadlineDate.getFullYear(),
            deadlineDate.getMonth(),
            deadlineDate.getDate()
        );

        const daysLeft = Math.ceil(
            (startOfDeadline - startOfToday) / (1000 * 60 * 60 * 24)
        );

        if (daysLeft < 0) return "Application closed";
        if (daysLeft === 0) return "Closes today";
        if (daysLeft === 1) return "Closes in 1 day";

        return `Closes in ${daysLeft} days`;
    };

    const deadlineLabel = getDeadlineLabel();
    const applicationClosed = deadlineLabel === "Application closed";

    // Open a validated external destination.
    const openExternalLink = (url) => {
        const validUrl = getValidExternalUrl(url);

        if (!validUrl) {
            toast.error("This external link is unavailable or invalid");
            return;
        }

        window.open(validUrl, "_blank", "noopener,noreferrer");
    };

    // Reset the previous job's assessment when the job changes.
    useEffect(() => {
        setPreApplyInsight(null);
        setPreApplyError("");
        setApplicationOpen(false);
    }, [id]);

    const canOpenModal = () => {
        if (!isJobSeeker) {
            toast.error("Please log in as a job seeker to continue");
            return false;
        }

        if (applicationClosed) {
            toast.error("Applications for this job are closed");
            return false;
        }

        return !applying;
    };

    // AI assessment works for BOTH internal and scraped jobs.
    const runAssessment = async () => {
        if (preApplyLoading) return;

        try {
            setPreApplyLoading(true);
            setPreApplyError("");

            const response = await axios.post(
                `${backendLink}/api/v1/ai/jobseeker/jobs/${id}/assess`,
                {},
                { withCredentials: true }
            );

            setPreApplyInsight(response.data.insight);

            window.dispatchEvent(new Event("aiUsageChanged"));
        } catch (insightError) {
            setPreApplyError(
                insightError.response?.data?.message ||
                "We could not check your job fit right now. Please try again."
            );
        } finally {
            setPreApplyLoading(false);
        }
    };

    const checkJobFit = () => {
        if (!canOpenModal()) return;

        setApplicationOpen(true);

        if (!preApplyInsight) runAssessment();
    };

    // Applying does not use up an AI check unless the user asks for one.
    const openApplicationForm = () => {
        if (!canOpenModal()) return;

        if (hasApplied) {
            toast.error("You have already applied for this job");
            return;
        }

        setCoverLetter("");
        setCvFile(null);
        setApplicationOpen(true);
    };

    const closeApplication = () => {
        if (applying) return;
        setApplicationOpen(false);
    };

    // Only SkillBridge jobs can be submitted through the internal application API.
    const applyJob = async (event) => {
        event.preventDefault();

        if (
            !isJobSeeker ||
            isScrapedJob ||
            applying ||
            hasApplied ||
            applicationClosed
        ) {
            return;
        }

        if (coverLetter.trim().length < 50) {
            toast.error("Write at least 50 characters in your cover letter");
            return;
        }

        if (!cvFile) {
            toast.error("Attach your CV as a PDF");
            return;
        }

        if (
            cvFile.type !== "application/pdf" &&
            !cvFile.name.toLowerCase().endsWith(".pdf")
        ) {
            toast.error("Only PDF CV files are accepted");
            return;
        }

        if (cvFile.size > 5 * 1024 * 1024) {
            toast.error("The PDF CV must be 5 MB or smaller");
            return;
        }

        const formData = new FormData();

        formData.append("coverLetter", coverLetter);
        formData.append("cv", cvFile);

        if (preApplyInsight) {
            formData.append(
                "preApplicationInsight",
                JSON.stringify(preApplyInsight)
            );
        }

        try {
            setApplying(true);

            const response = await axios.post(
                `${backendLink}/api/v1/jobseeker/apply/${job._id}`,
                formData,
                {
                    withCredentials: true,
                    headers: {
                        "Content-Type": "multipart/form-data"
                    }
                }
            );

            setHasApplied(true);
            setApplicationOpen(false);

            toast.success(
                response.data.message || "Application submitted successfully"
            );
        } catch (applyError) {
            if (applyError.response?.status === 409) {
                setHasApplied(true);
                setApplicationOpen(false);
            }

            toast.error(
                applyError.response?.data?.message ||
                "Could not submit your application"
            );
        } finally {
            setApplying(false);
        }
    };

    const retryFetch = () => {
        setLoading(true);
        setError("");

        axios.get(`${backendLink}/api/v1/auth/job-details/${id}`, {
            withCredentials: true
        })
            .then((response) => {
                setJob(response?.data?.jobDetails || null);
            })
            .catch((fetchError) => {
                setError(
                    fetchError.response?.data?.message ||
                    "We could not load this job right now. Please try again."
                );
            })
            .finally(() => setLoading(false));
    };

    return (
        <main className="bg-light min-vh-100 py-4 py-md-5">
            <div className="container">
                <Link
                    to="/all-jobs"
                    className="btn btn-link text-decoration-none px-0 mb-3"
                >
                    <FaArrowLeft className="me-2" />
                    Back to all jobs
                </Link>

                {loading ? (
                    <div className="row g-4" aria-label="Loading job details">
                        <div className="col-lg-8">
                            <div className="card border-0 shadow-sm rounded-4 p-4 placeholder-glow">
                                <span className="placeholder col-3 rounded mb-3"></span>
                                <span className="placeholder col-8 rounded mb-3"></span>
                                <span className="placeholder col-5 rounded mb-4"></span>
                                <span className="placeholder col-12 rounded mb-2"></span>
                                <span className="placeholder col-12 rounded mb-2"></span>
                                <span className="placeholder col-9 rounded"></span>
                            </div>
                        </div>

                        <div className="col-lg-4">
                            <div className="card border-0 shadow-sm rounded-4 p-4 placeholder-glow">
                                <span className="placeholder col-7 rounded mb-3"></span>
                                <span className="placeholder col-12 rounded py-3"></span>
                            </div>
                        </div>
                    </div>
                ) : error ? (
                    <div className="card border-0 shadow-sm rounded-4 text-center p-4 p-md-5">
                        <div
                            className="mx-auto bg-danger bg-opacity-10 text-danger rounded-circle d-flex align-items-center justify-content-center mb-3"
                            style={{ width: 64, height: 64 }}
                        >
                            <FaWifi size={26} />
                        </div>

                        <h1 className="h4 fw-bold">
                            This job could not be loaded
                        </h1>

                        <p className="text-muted mb-4 mx-auto" style={{ maxWidth: 480 }}>
                            {error}
                        </p>

                        <button
                            type="button"
                            className="btn btn-primary px-4"
                            onClick={retryFetch}
                        >
                            Try again
                        </button>
                    </div>
                ) : !job ? (
                    <div className="card border-0 shadow-sm rounded-4 text-center p-4 p-md-5">
                        <div
                            className="mx-auto bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center mb-3"
                            style={{ width: 64, height: 64 }}
                        >
                            <FaBriefcase size={26} />
                        </div>

                        <h1 className="h4 fw-bold">Job not found</h1>

                        <p className="text-muted mb-4">
                            This opportunity may have been removed or is no longer available.
                        </p>

                        <Link to="/all-jobs" className="btn btn-primary px-4">
                            Browse other jobs
                        </Link>
                    </div>
                ) : (
                    <div className="row g-4 align-items-start">
                        <article className="col-lg-8">
                            <div className="card border-0 shadow-sm rounded-4">
                                <div className="card-body p-4 p-md-5">
                                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
                                        <div>
                                            <div className="d-flex flex-wrap gap-2 mb-2">
                                                <span
                                                    className="badge px-3 py-2"
                                                    style={{
                                                        backgroundColor: "#e7f1ff",
                                                        color: "#0d6efd",
                                                        fontSize: "0.8rem"
                                                    }}
                                                >
                                                    {job.employmentType || "Not specified"}
                                                </span>

                                                {isScrapedJob && (
                                                    <span className="badge bg-info bg-opacity-10 text-info px-3 py-2">
                                                        External job
                                                    </span>
                                                )}
                                            </div>

                                            <h1 className="h3 fw-bold mb-2">
                                                {job.jobTitle}
                                            </h1>

                                            <div className="text-primary fw-semibold">
                                                <FaBuilding className="me-2" />
                                                {job.companyName || "Company"}
                                            </div>
                                        </div>

                                        <span
                                            className={`badge ${
                                                applicationClosed
                                                    ? "bg-secondary"
                                                    : "bg-success"
                                            } bg-opacity-10 ${
                                                applicationClosed
                                                    ? "text-secondary"
                                                    : "text-success"
                                            } px-3 py-2`}
                                        >
                                            <FaCalendarAlt className="me-1" />
                                            {deadlineLabel}
                                        </span>
                                    </div>

                                    <div className="d-flex flex-wrap gap-3 gap-md-4 border-top border-bottom py-3 mb-4">
                                        <span className="text-muted">
                                            <FaMapMarkerAlt className="text-primary me-2" />
                                            {job.location || "Location not specified"}
                                        </span>

                                        {job.experience && (
                                            <span className="text-muted">
                                                <FaClock className="text-primary me-2" />
                                                {job.experience}
                                            </span>
                                        )}
                                    </div>

                                    <section className="mb-4">
                                        <h2 className="h5 fw-bold mb-3">
                                            About this role
                                        </h2>

                                        <p
                                            className="text-muted mb-0"
                                            style={{
                                                lineHeight: "1.85",
                                                whiteSpace: "pre-line"
                                            }}
                                        >
                                            {job.jobDescription ||
                                                "No role description was provided."}
                                        </p>
                                    </section>

                                    <section>
                                        <h2 className="h5 fw-bold mb-3">
                                            Requirements
                                        </h2>

                                        <p
                                            className="text-muted mb-0"
                                            style={{
                                                lineHeight: "1.85",
                                                whiteSpace: "pre-line"
                                            }}
                                        >
                                            {job.jobRequirements ||
                                                "No specific requirements were provided."}
                                        </p>

                                        {requiredSkills.length > 0 && (
                                            <div className="d-flex flex-wrap gap-2 mt-3">
                                                {requiredSkills.map((skill, index) => (
                                                    <span
                                                        className="badge px-3 py-2"
                                                        style={{
                                                            backgroundColor: "#e7f1ff",
                                                            color: "#0d6efd",
                                                            fontSize: "0.8rem"
                                                        }}
                                                        key={`${skill}-${index}`}
                                                    >
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </section>

                                    {isScrapedJob && (
                                        <section className="mt-5 border-top pt-4">
                                            <h2 className="h5 fw-bold mb-3">
                                                <FaInfoCircle className="text-primary me-2" />
                                                How to apply
                                            </h2>

                                            <div className="alert alert-secondary small">
                                                <strong>Disclaimer:</strong>{" "}
                                                {EXTERNAL_JOB_DISCLAIMER}
                                            </div>

                                            {applicationClosed ? (
                                                <div className="alert alert-secondary small mb-0">
                                                    Applications for this job are closed.
                                                </div>
                                            ) : applicationUrl ? (
                                                <div className="alert alert-info small mb-0">
                                                    To apply,{" "}
                                                    <a
                                                        href={applicationUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="alert-link"
                                                    >
                                                        go to the application page
                                                    </a>
                                                    . Please confirm the requirements and
                                                    deadline there.
                                                </div>
                                            ) : (
                                                <div className="alert alert-warning small mb-0">
                                                    We don't have a confirmed application link
                                                    for this job yet. Please check back later
                                                    or{" "}
                                                    <Link to="/all-jobs" className="alert-link">
                                                        browse other jobs
                                                    </Link>
                                                    .
                                                </div>
                                            )}
                                        </section>
                                    )}
                                </div>
                            </div>
                        </article>

                        {!status && (
                            <aside className="col-lg-4">
                                <div className="card border-0 shadow-sm rounded-4">
                                    <div className="card-body p-4">
                                        <h2 className="h5 fw-bold mb-2">
                                            Interested in this job?
                                        </h2>

                                        <p className="text-muted small">
                                            Sign in as a job seeker to apply and check
                                            how well you match.
                                        </p>

                                        <Link to="/login" className="btn btn-primary w-100">
                                            Sign in
                                        </Link>
                                    </div>
                                </div>
                            </aside>
                        )}

                        {isJobSeeker && (
                            <aside className="col-lg-4">
                                <div
                                    className="card border-0 shadow-sm rounded-4 sticky-lg-top"
                                    style={{ top: "1.5rem" }}
                                >
                                    <div className="card-body p-4">
                                        <div className="d-flex align-items-center gap-2 mb-3">
                                            <FaRobot className="text-primary" />

                                            <h2 className="h5 fw-bold mb-0">
                                                AI Job Fit
                                            </h2>
                                        </div>

                                        <p className="text-muted small">
                                            SkillBridge AI compares your skills and projects
                                            with this job's requirements to help you understand
                                            how well you match the opportunity.
                                        </p>

                                        <button
                                            type="button"
                                            className="btn btn-outline-primary w-100 py-2 fw-semibold mb-3"
                                            disabled={
                                                applicationClosed ||
                                                applying ||
                                                preApplyLoading
                                            }
                                            onClick={checkJobFit}
                                        >
                                            <FaRobot className="me-2" />

                                            {preApplyLoading
                                                ? "Assessing your profile..."
                                                : "Check My Job Fit"}
                                        </button>

                                        {isScrapedJob ? (
                                            <div className="border-top pt-3 mt-2">
                                                <h3 className="h6 fw-bold mb-2">
                                                    Apply with the employer
                                                </h3>

                                                <p className="text-muted small">
                                                    {applicationUrl
                                                        ? "The application opens in a new tab."
                                                        : "No application link is available yet."}
                                                </p>

                                                <button
                                                    type="button"
                                                    className="btn btn-primary w-100 py-2 fw-semibold"
                                                    disabled={
                                                        applicationClosed ||
                                                        !applicationUrl
                                                    }
                                                    onClick={() =>
                                                        openExternalLink(applicationUrl)
                                                    }
                                                >
                                                    {applicationClosed
                                                        ? "Application closed"
                                                        : applicationUrl
                                                            ? "Apply on Employer's Website"
                                                            : "Not available yet"}

                                                    {applicationUrl && !applicationClosed && (
                                                        <FaExternalLinkAlt className="ms-2" />
                                                    )}
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="border-top pt-3 mt-2">
                                                <h3 className="h6 fw-bold mb-2">
                                                    Apply through SkillBridge
                                                </h3>

                                                <p className="text-muted small">
                                                    Your CV and cover letter will be submitted
                                                    directly through SkillBridge.
                                                </p>

                                                <button
                                                    type="button"
                                                    className="btn btn-primary w-100 py-2 fw-semibold"
                                                    disabled={
                                                        applicationClosed ||
                                                        applying ||
                                                        hasApplied
                                                    }
                                                    onClick={openApplicationForm}
                                                >
                                                    {applicationClosed
                                                        ? "Application closed"
                                                        : hasApplied
                                                            ? "Application submitted"
                                                            : "Apply now"}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </aside>
                        )}
                    </div>
                )}

                {/* AI assessment and application modal */}
                {applicationOpen && (
                    <div
                        className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
                        style={{
                            background: "rgba(15, 23, 42, 0.58)",
                            zIndex: 1090
                        }}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Job fit and application"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                closeApplication();
                            }
                        }}
                    >
                        <div
                            className="card border-0 shadow-lg rounded-4 w-100"
                            style={{
                                maxWidth: 760,
                                maxHeight: "92vh",
                                overflowY: "auto"
                            }}
                        >
                            <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center p-4 pb-2">
                                <div>
                                    <h2 className="h5 fw-bold mb-1">
                                        {isScrapedJob
                                            ? "AI Job Fit Assessment"
                                            : "Your application"}
                                    </h2>

                                    <p className="text-muted small mb-0">
                                        {job?.jobTitle} at {job?.companyName}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="btn btn-light rounded-circle"
                                    onClick={closeApplication}
                                    disabled={applying}
                                    aria-label="Close"
                                >
                                    <FaTimes />
                                </button>
                            </div>

                            <div className="card-body p-4">
                                <div className="border rounded-4 p-3 mb-4">
                                    <div className="d-flex align-items-center gap-2 mb-3">
                                        <FaRobot className="text-primary" />

                                        <h3 className="h6 fw-bold mb-0">
                                            Your qualification insight
                                        </h3>
                                    </div>

                                    {preApplyLoading ? (
                                        <div className="d-flex align-items-center gap-2 text-muted small py-2">
                                            <span
                                                className="spinner-border spinner-border-sm text-primary"
                                                role="status"
                                            ></span>

                                            Comparing your skills and projects with this role...
                                        </div>
                                    ) : preApplyError ? (
                                        <div className="alert alert-warning mb-0 py-2 small">
                                            <p className="mb-2">{preApplyError}</p>

                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary"
                                                onClick={runAssessment}
                                            >
                                                Try assessment again
                                            </button>
                                        </div>
                                    ) : preApplyInsight ? (
                                        <>
                                            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
                                                <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-2 text-uppercase">
                                                    {preApplyInsight.qualification}
                                                </span>

                                                <strong className="text-primary">
                                                    {preApplyInsight.qualificationScore}% fit
                                                </strong>
                                            </div>

                                            <p className="small text-muted mb-3">
                                                {preApplyInsight.summary}
                                            </p>

                                            {preApplyInsight.matchedRequirements?.length > 0 && (
                                                <div className="mb-3">
                                                    <small className="fw-bold d-block mb-2">
                                                        Matched requirements
                                                    </small>

                                                    <ul className="small text-muted mb-0">
                                                        {preApplyInsight.matchedRequirements.map((item, index) => (
                                                            <li key={`${item}-${index}`}>
                                                                {item}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}

                                            {preApplyInsight.missingRequirements?.length > 0 && (
                                                <div className="mb-3">
                                                    <small className="fw-bold d-block mb-2">
                                                        Gaps or unclear areas
                                                    </small>

                                                    <ul className="small text-muted mb-0">
                                                        {preApplyInsight.missingRequirements.map((item, index) => (
                                                            <li key={`${item}-${index}`}>
                                                                {item}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}

                                            {preApplyInsight.actionAdvice && (
                                                <p className="small mb-0">
                                                    <strong>Recommended action:</strong>{" "}
                                                    {preApplyInsight.actionAdvice}
                                                </p>
                                            )}

                                            <small className="text-muted d-block mt-3">
                                                AI guidance only; it does not guarantee eligibility or acceptance.
                                            </small>
                                        </>
                                    ) : (
                                        <div>
                                            <p className="text-muted small mb-2">
                                                Want to see how well you match before applying?
                                            </p>

                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary"
                                                onClick={runAssessment}
                                            >
                                                Check My Job Fit
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Scraped jobs use external applications, never the internal apply API. */}
                                {isScrapedJob && (
                                    <div className="alert alert-secondary small">
                                        <strong>Disclaimer:</strong>{" "}
                                        {EXTERNAL_JOB_DISCLAIMER}
                                    </div>
                                )}

                                {isScrapedJob ? (
                                    applicationUrl ? (
                                        <div>
                                            <p className="text-muted small">
                                                Ready to apply? The employer handles this
                                                application on their own site.
                                            </p>

                                            <button
                                                type="button"
                                                className="btn btn-primary w-100 py-2 fw-semibold"
                                                disabled={applicationClosed}
                                                onClick={() =>
                                                    openExternalLink(applicationUrl)
                                                }
                                            >
                                                Apply on Employer's Website
                                                <FaExternalLinkAlt className="ms-2" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="alert alert-warning small mb-0">
                                            You can't apply for this job yet because we don't
                                            have a confirmed application link.
                                        </div>
                                    )
                                ) : hasApplied ? (
                                    <div className="alert alert-success small mb-0">
                                        You have already applied for this job.
                                    </div>
                                ) : (
                                    /* Internal SkillBridge job application form. */
                                    <form onSubmit={applyJob}>
                                        <div className="mb-4">
                                            <label
                                                htmlFor="cover-letter"
                                                className="form-label fw-semibold"
                                            >
                                                Cover letter
                                            </label>

                                            <textarea
                                                id="cover-letter"
                                                className="form-control"
                                                rows="7"
                                                maxLength={5000}
                                                minLength={50}
                                                value={coverLetter}
                                                onChange={(event) =>
                                                    setCoverLetter(event.target.value)
                                                }
                                                placeholder="Explain why you are interested and how your experience matches this role..."
                                                required
                                            />

                                            <div className="d-flex justify-content-between mt-2">
                                                <small className="text-muted">
                                                    Minimum 50 characters
                                                </small>

                                                <small className="text-muted">
                                                    {coverLetter.length}/5000
                                                </small>
                                            </div>
                                        </div>

                                        <div className="mb-2">
                                            <label
                                                htmlFor="cv-file"
                                                className="form-label fw-semibold"
                                            >
                                                CV / Resume
                                            </label>

                                            <input
                                                id="cv-file"
                                                type="file"
                                                className="form-control"
                                                accept="application/pdf,.pdf"
                                                onChange={(event) =>
                                                    setCvFile(event.target.files?.[0] || null)
                                                }
                                                required
                                            />

                                            <small className="text-muted d-block mt-2">
                                                <FaFilePdf className="me-2 text-danger" />
                                                PDF only, 5 MB maximum.
                                            </small>

                                            {cvFile && (
                                                <small className="text-dark d-block mt-2">
                                                    Selected: {cvFile.name}
                                                </small>
                                            )}
                                        </div>

                                        <div className="d-flex justify-content-end gap-2 mt-4">
                                            <button
                                                type="button"
                                                className="btn btn-outline-secondary"
                                                onClick={closeApplication}
                                                disabled={applying}
                                            >
                                                Cancel
                                            </button>

                                            <button
                                                type="submit"
                                                className="btn btn-primary"
                                                disabled={applying}
                                            >
                                                {applying ? (
                                                    <>
                                                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                                        Submitting...
                                                    </>
                                                ) : (
                                                    "Submit application" 
                                                )}
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
};

export default JobDetails;
