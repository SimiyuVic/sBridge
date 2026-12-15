
import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import toast from "react-hot-toast";
import {
    FaBriefcase,
    FaMapMarkerAlt,
    FaClock,
    FaCheckCircle,
    FaMoneyBillWave,
    FaArrowRight
} from "react-icons/fa";
import { Link } from "react-router-dom"
import Pagination from "../../components/Pagination";

const JobList = () => {

    const backendLink = useSelector((state) => state.prod.link);
    const userData = useSelector((state) => state.auth.user);

    const [jobs, setJobs] = useState(null);
    const [loading, setLoading] = useState(true);
    const [initiatingPaymentJobIds, setInitiatingPaymentJobIds] = useState([]);
    const [pollingPaymentJobIds, setPollingPaymentJobIds] = useState([]);
    const paymentPollTimers = useRef({});
    const phoneNumber = userData?.phone;
    const [currentPage, setCurrentPage] = useState(1);
    const jobsPerPage = 8;

    const fetchJobs = useCallback(async () => {
        try {
            const response = await axios.get(
                `${backendLink}/api/v1/employer/fetch-jobs`,
                { withCredentials: true }
            );

            setJobs(response.data.jobs);
            return response.data.jobs;
        }
        catch (error) {
            toast.error(
                error.response?.data?.message || "Failed to fetch jobs"
            );
            return null;
        }
        finally {
            setLoading(false);
        }
    }, [backendLink]);

    useEffect(() => {
        fetchJobs();
    }, [fetchJobs]);

    useEffect(() => {
        return () => {
            Object.values(paymentPollTimers.current).forEach((timer) => clearTimeout(timer));
        };
    }, []);

    const stopPaymentPolling = (jobId) => {
        if (paymentPollTimers.current[jobId]) {
            clearTimeout(paymentPollTimers.current[jobId]);
            delete paymentPollTimers.current[jobId];
        }
        setPollingPaymentJobIds((current) =>
            current.filter((pollingJobId) => pollingJobId !== jobId)
        );
    };

    const pollPaymentStatus = (jobId) => {
        let attempts = 0;
        const maxAttempts = 20;

        stopPaymentPolling(jobId);
        setPollingPaymentJobIds((current) =>
            current.includes(jobId) ? current : [...current, jobId]
        );

        const checkPaymentStatus = async () => {
            attempts += 1;

            const updatedJobs = await fetchJobs();
            if (!updatedJobs) {
                if (attempts < maxAttempts) {
                    paymentPollTimers.current[jobId] = setTimeout(checkPaymentStatus, 3000);
                } else {
                    stopPaymentPolling(jobId);
                    setJobs((currentJobs = []) =>
                        currentJobs.map((job) =>
                            job._id === jobId
                                ? { ...job, paymentStatus: "unpaid" }
                                : job
                        )
                    );
                    toast.error("Payment status is taking longer than expected");
                }
                return;
            }

            const updatedJob = updatedJobs.find((job) => job._id === jobId);

            if (updatedJob?.paymentStatus === "paid" || updatedJob?.isPublished) {
                stopPaymentPolling(jobId);
                toast.success("Payment successful. Job published!");
            } else if (updatedJob?.paymentStatus === "unpaid" || attempts >= maxAttempts) {
                stopPaymentPolling(jobId);
                setJobs((currentJobs = []) =>
                    currentJobs.map((job) =>
                        job._id === jobId
                            ? { ...job, paymentStatus: "unpaid" }
                            : job
                    )
                );

                if (attempts < maxAttempts) {
                    toast.error("Payment was not completed");
                } else {
                    toast.error("Payment status is taking longer than expected");
                }
            } else if (attempts < maxAttempts) {
                paymentPollTimers.current[jobId] = setTimeout(checkPaymentStatus, 3000);
            }
        };

        paymentPollTimers.current[jobId] = setTimeout(checkPaymentStatus, 3000);
    };

    // Pay for a job
    const payJob = async (jobId) => {

        if (!phoneNumber) {
            toast.error("Phone number is missing from your account");
            return;
        }

        const paymentDetails = { jobId, phoneNumber };

        try {
            setInitiatingPaymentJobIds((current) => [...current, jobId]);
            await axios.post(`${backendLink}/api/v1/mpesa/stk-push`, paymentDetails, {
                withCredentials: true
            });

            setJobs((currentJobs = []) =>
                currentJobs.map((job) =>
                    job._id === jobId
                        ? { ...job, paymentStatus: "pending" }
                        : job
                )
            );

            toast.success("Initiated STK push. Check your phone");
            pollPaymentStatus(jobId);

        } catch (error) {
            toast.error(error.response?.data?.message || "Could not initiate STK push");
        } finally {
            setInitiatingPaymentJobIds((current) =>
                current.filter((initiatingJobId) => initiatingJobId !== jobId)
            );
        }
    };

    //delete job
    const deleteJob = async (jobId) => {
        try {
            const response = await axios.delete(`${backendLink}/api/v1/employer/delete-job/${jobId}`, {
                withCredentials: true
            });

            if (response.data.success) {
                toast.success(response?.data.message);

                // Remove the deleted job from UI
                setJobs((prevJobs = []) => prevJobs.filter((job) => job._id !== jobId));
            }
        } catch (error) {
            toast.error(error.response?.data.message || "Failed to delete job");
        }
    }

    const publishedJobs = jobs?.filter(
        (job) => job.paymentStatus === "paid"
    ).length || 0;

    const unpaidJobs = jobs?.filter(
        (job) => job.paymentStatus === "unpaid"
    ).length || 0;

    return (
        <div className="container-fluid py-4">

            {/* Header */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h4 className="fw-bold mb-1">My Job Listings</h4>
                    <p className="text-muted mb-0">
                        Manage your job postings and publication status.
                    </p>
                    <Pagination
                        currentPage={currentPage}
                        totalPages={Math.ceil((jobs || []).length / jobsPerPage)}
                        onPageChange={(page) => setCurrentPage(page)}
                    />
                </div>

                <span className="badge bg-light text-dark border px-3 py-2">
                    <FaBriefcase className="me-2" />
                    {jobs?.length || 0} Total Jobs
                </span>
            </div>

            {/* Statistics */}
            <div className="row g-3 mb-4">

                <div className="col-md-4">
                    <div className="card border-0 shadow-sm rounded-3">
                        <div className="card-body p-4">
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <p className="text-muted small mb-2">
                                        Total Jobs
                                    </p>
                                    <h3 className="fw-bold mb-0">
                                        {jobs?.length || 0}
                                    </h3>
                                </div>
                                <div className="bg-primary bg-opacity-10 text-primary rounded-3 p-3">
                                    <FaBriefcase size={22} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card border-0 shadow-sm rounded-3">
                        <div className="card-body p-4">
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <p className="text-muted small mb-2">
                                        Published Jobs
                                    </p>
                                    <h3 className="fw-bold text-success mb-0">
                                        {publishedJobs}
                                    </h3>
                                </div>
                                <div className="bg-success bg-opacity-10 text-success rounded-3 p-3">
                                    <FaCheckCircle size={22} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card border-0 shadow-sm rounded-3">
                        <div className="card-body p-4">
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <p className="text-muted small mb-2">
                                        Pending Payments
                                    </p>
                                    <h3 className="fw-bold text-warning mb-0">
                                        {unpaidJobs}
                                    </h3>
                                </div>
                                <div className="bg-warning bg-opacity-10 text-warning rounded-3 p-3">
                                    <FaMoneyBillWave size={22} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            {/* Job Listings */}
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">Your Postings</h5>
                <small className="text-muted">
                    Manage and publish your jobs
                </small>
            </div>

            {loading ? (

                <div className="text-center py-5">
                    <div className="spinner-border text-primary"></div>
                    <p className="text-muted mt-3">Loading your jobs...</p>
                </div>

            ) : jobs?.length === 0 ? (

                <div className="card border-0 shadow-sm rounded-3">
                    <div className="card-body text-center py-5">
                        <FaBriefcase size={40} className="text-muted mb-3" />
                        <h5 className="fw-bold">No jobs posted yet</h5>
                        <p className="text-muted mb-0">
                            Your job postings will appear here once you create them.
                        </p>
                    </div>
                </div>

            ) : (

                <div className="row g-3">

                    {jobs?.slice((currentPage - 1) * jobsPerPage, currentPage * jobsPerPage).map((job) => (

                        <div className="col-12" key={job._id}>

                            <div className="card border-0 shadow-sm rounded-3">

                                <div className="card-body p-4">

                                    <div className="row align-items-center g-3">

                                        {/* Job Information */}
                                        <div className="col-lg-8">

                                            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">

                                                <h5 className="fw-bold mb-0">
                                                    {job.jobTitle}
                                                </h5>

                                                {job.paymentStatus === "paid" ? (
                                                    <span className="badge bg-success bg-opacity-10 text-success px-3 py-2">
                                                        <FaCheckCircle className="me-1" />
                                                        Published
                                                    </span>
                                                ) : pollingPaymentJobIds.includes(job._id) ? (
                                                    <span className="badge bg-info bg-opacity-10 text-info px-3 py-2">
                                                        <span
                                                            className="spinner-border spinner-border-sm me-1"
                                                            role="status"
                                                            aria-hidden="true"
                                                        ></span>
                                                        Awaiting Payment
                                                    </span>
                                                ) : job.paymentStatus === "pending" ? (
                                                    <span className="badge bg-warning bg-opacity-10 text-warning px-3 py-2">
                                                        Pending Payment
                                                    </span>
                                                ) : (
                                                    <span className="badge bg-warning bg-opacity-10 text-warning px-3 py-2">
                                                        Pending Payment
                                                    </span>
                                                )}
                                                <Pagination
                                                    currentPage={currentPage}
                                                    totalPages={Math.ceil((jobs || []).length / jobsPerPage)}
                                                    onPageChange={(page) => setCurrentPage(page)}
                                                />
                                            </div>

                                            <div className="d-flex flex-wrap gap-3 text-muted small mb-3">

                                                <span>
                                                    <FaMapMarkerAlt className="me-1" />
                                                    {job.location}
                                                </span>

                                                <span>
                                                    <FaClock className="me-1" />
                                                    {job.experience}
                                                </span>

                                                {job.employmentType && (
                                                    <span>
                                                        <FaBriefcase className="me-1" />
                                                        {job.employmentType}
                                                    </span>
                                                )}

                                            </div>

                                            <p className="text-muted mb-0" style={{ lineHeight: "1.7" }}>
                                                {job.jobDescription?.slice(0, 150)}
                                                {job.jobDescription?.length > 150 && "..."}
                                            </p>

                                            <Link
                                                className="btn btn-primary"
                                                aria-disabled={
                                                    initiatingPaymentJobIds.includes(job._id) ||
                                                    pollingPaymentJobIds.includes(job._id)
                                                }
                                                onClick={(event) => {
                                                    if (
                                                        initiatingPaymentJobIds.includes(job._id) ||
                                                        pollingPaymentJobIds.includes(job._id)
                                                    ) {
                                                        event.preventDefault();
                                                    }
                                                }}
                                                style={
                                                    initiatingPaymentJobIds.includes(job._id) ||
                                                    pollingPaymentJobIds.includes(job._id)
                                                        ? { pointerEvents: "none", opacity: "0.65" }
                                                        : undefined
                                                }
                                                to={`/employer/edit-job/${job._id}`}
                                            >
                                                View Job
                                            </Link>
                                            <button
                                                className="btn btn-danger ms-2"
                                                disabled={
                                                    initiatingPaymentJobIds.includes(job._id) ||
                                                    pollingPaymentJobIds.includes(job._id)
                                                }
                                                onClick={
                                                    () => {
                                                        const confirmDelete = window.confirm(
                                                            "Are you sure you want to delete this job? This action cannot be undone"
                                                        );

                                                        if (confirmDelete) {
                                                            deleteJob(job._id)
                                                        }
                                                    }
                                                }
                                            >
                                                Delete Job
                                            </button>

                                        </div>

                                        {/* Actions */}
                                        <div className="col-lg-4">

                                            <div className="d-flex flex-column align-items-lg-end gap-2">

                                                {job.paymentStatus === "unpaid" || job.paymentStatus === "pending" ? (

                                                    <>
                                                        <button
                                                            className="btn btn-primary px-4 py-2 fw-semibold"
                                                            disabled={
                                                                initiatingPaymentJobIds.includes(job._id) ||
                                                                pollingPaymentJobIds.includes(job._id)
                                                            }
                                                            onClick={
                                                                () => {
                                                                    {
                                                                        const confirmPaymentt = window.confirm(
                                                                            "Do you wish to pay for this Job?"
                                                                        );

                                                                        if (confirmPaymentt) {
                                                                            payJob(job._id)
                                                                        }
                                                                    }
                                                                }
                                                            }
                                                        >
                                                            {initiatingPaymentJobIds.includes(job._id) ? (
                                                                <>
                                                                    <span
                                                                        className="spinner-border spinner-border-sm me-2"
                                                                        role="status"
                                                                        aria-hidden="true"
                                                                    ></span>
                                                                    Initiating STK Push...
                                                                </>
                                                            ) : pollingPaymentJobIds.includes(job._id) ? (
                                                                <>
                                                                    <span
                                                                        className="spinner-border spinner-border-sm me-2"
                                                                        role="status"
                                                                        aria-hidden="true"
                                                                    ></span>
                                                                    Waiting for Payment...
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <FaMoneyBillWave className="me-2" />
                                                                    Pay & Publish
                                                                    <FaArrowRight className="ms-2" />
                                                                </>
                                                            )}
                                                        </button>

                                                        <small className="text-muted">
                                                            Complete payment to publish this job
                                                        </small>
                                                    </>

                                                ) : (

                                                    <span className="text-success fw-semibold">
                                                        <FaCheckCircle className="me-2" />
                                                        Successfully Published
                                                    </span>

                                                )}

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>

                    ))}

                </div>

            )}

        </div>
    );
};

export default JobList;