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
    FaWifi
} from "react-icons/fa";



const JobDetails = () => {

    const { id } = useParams();
    const [loading, setLoading] = useState(true);
    const [job, setJob] = useState(null);
    const [error, setError] = useState("");
    const [applying, setApplying] = useState(false);
    const [hasApplied, setHasApplied] = useState(false);
    const backendLink = useSelector((state) => state.prod.link);
    const status = useSelector((state) => state.auth.isLoggedIn);
    const user = useSelector((state) => state.auth.user);
    const userRole = typeof user === "string" ? user : user?.role;
    const isJobSeeker = Boolean(status && userRole === "jobseeker");

    useEffect(() => {
        let isMounted = true;

        const fetchJobDetails = async () => {
            try {
                setLoading(true);
                setError("");
                const response = await axios.get(`${backendLink}/api/v1/auth/job-details/${id}`, {
                    withCredentials: true
                });
                if (isMounted) {
                    setJob(response?.data?.jobDetails || null);
                }
            }
            catch (fetchError) {
                if (isMounted) {
                    setError(
                        fetchError.response?.data?.message ||
                        "We could not load this job right now. Please try again."
                    );
                }
            }
            finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }
        fetchJobDetails();

        return () => {
            isMounted = false;
        };
    }, [backendLink, id]);


    //apply job
    const applyJob = async (jobId) => {
        if (!isJobSeeker || applying || hasApplied || applicationClosed) return;
        

        try {
            setApplying(true);
            const response = await axios.post(
                `${backendLink}/api/v1/jobseeker/apply/${jobId}`,
                {},
                { withCredentials: true }
            );
            setHasApplied(true);
            toast.success(response.data.message || "Application submitted successfully");
        } catch (applyError) {
            if (applyError.response?.status === 409) {
                setHasApplied(true);
            }
            toast.error(
                applyError.response?.data?.message ||
                "Could not submit your application"
            );
        } finally {
            setApplying(false);
        }
    };

    const getDeadlineLabel = () => {
        if (!job?.deadline) return "Deadline not specified";

        const deadlineDate = new Date(job.deadline);
        if (Number.isNaN(deadlineDate.getTime())) return "Deadline unavailable";

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfDeadline = new Date(
            deadlineDate.getFullYear(),
            deadlineDate.getMonth(),
            deadlineDate.getDate()
        );
        const daysLeft = Math.ceil((startOfDeadline - startOfToday) / (1000 * 60 * 60 * 24));

        if (daysLeft < 0) return "Application closed";
        if (daysLeft === 0) return "Closes today";
        if (daysLeft === 1) return "Closes in 1 day";
        return `Closes in ${daysLeft} days`;
    };

    const deadlineLabel = getDeadlineLabel();
    const applicationClosed = deadlineLabel === "Application closed";

    const retryFetch = () => {
        setLoading(true);
        setError("");
        axios.get(`${backendLink}/api/v1/auth/job-details/${id}`, {
            withCredentials: true
        })
            .then((response) => setJob(response?.data?.jobDetails || null))
            .catch((fetchError) => setError(
                fetchError.response?.data?.message ||
                "We could not load this job right now. Please try again."
            ))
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
                        <h1 className="h4 fw-bold">This job could not be loaded</h1>
                        <p className="text-muted mb-4 mx-auto" style={{ maxWidth: 480 }}>
                            {error}
                        </p>
                        <button type="button" className="btn btn-primary px-4" onClick={retryFetch}>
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
                                            <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-2 mb-3">
                                                {job.employmentType || "Full time"}
                                            </span>
                                            <h1 className="h3 fw-bold mb-2">{job.jobTitle}</h1>
                                            <div className="text-primary fw-semibold">
                                                <FaBuilding className="me-2" />
                                                {job.companyName || "Company"}
                                            </div>
                                        </div>

                                        <span className={`badge ${applicationClosed ? "bg-secondary" : "bg-success"} bg-opacity-10 ${applicationClosed ? "text-secondary" : "text-success"} px-3 py-2`}>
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
                                        <h2 className="h5 fw-bold mb-3">About this role</h2>
                                        <p className="text-muted mb-0" style={{ lineHeight: "1.85", whiteSpace: "pre-line" }}>
                                            {job.jobDescription || "No role description was provided."}
                                        </p>
                                    </section>

                                    <section>
                                        <h2 className="h5 fw-bold mb-3">Requirements</h2>
                                        <p className="text-muted mb-0" style={{ lineHeight: "1.85", whiteSpace: "pre-line" }}>
                                            {job.jobRequirements || "No specific requirements were provided."}
                                        </p>
                                    </section>
                                </div>
                            </div>
                        </article>

                        {isJobSeeker && (
                            <aside className="col-lg-4">
                                <div className="card border-0 shadow-sm rounded-4 sticky-lg-top" style={{ top: "1.5rem" }}>
                                    <div className="card-body p-4">
                                        <div className="d-flex align-items-center gap-2 mb-3">
                                            <FaCheckCircle className="text-success" />
                                            <h2 className="h5 fw-bold mb-0">Interested in this role?</h2>
                                        </div>
                                        <p className="text-muted small">
                                            Review the role requirements and submit your application before the deadline.
                                        </p>
                                        <button
                                            type="button"
                                            className="btn btn-primary w-100 py-2 fw-semibold"
                                            disabled={applicationClosed || applying || hasApplied}
                                            onClick={
                                                ()=>{
                                                    applyJob(job._id)
                                                }
                                            }
                                        >
                                            {applicationClosed
                                                ? "Application closed"
                                                : applying
                                                    ? (
                                                        <>
                                                            <span
                                                                className="spinner-border spinner-border-sm me-2"
                                                                role="status"
                                                                aria-hidden="true"
                                                            ></span>
                                                            Submitting application...
                                                        </>
                                                    )
                                                    : hasApplied
                                                        ? "Application submitted"
                                                        : "Apply now"}
                                        </button>
                                    </div>
                                </div>
                            </aside>
                        )}
                    </div>
                )}
                </div>
        </main>
    );
}

export default JobDetails;