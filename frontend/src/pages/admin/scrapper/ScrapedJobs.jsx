
import Pagination from "../../../components/Pagination";

const ScrapedJobs = ({
    jobs,
    loading,
    search,
    onSearchChange,
    totalJobs,
    currentPage,
    totalPages,
    onPageChange,
    selectedJob,
    setSelectedJob,
    rejectingJob,
    setRejectingJob,
    rejectionReason,
    setRejectionReason,
    onApprove,
    onReject,
    formatDate
}) => {
    return (
        <>
            {/* Imported Jobs */}
            <div className="card border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                        <div>
                            <h5 className="fw-bold mb-1">
                                Imported Jobs
                            </h5>

                            <small className="text-muted">
                                Review and approve external job opportunities.
                            </small>
                        </div>

                        <span className="badge bg-warning bg-opacity-10 text-warning px-3 py-2">
                            {totalJobs} Pending
                        </span>
                    </div>

                    {/* Search */}
                    <div className="mb-3">
                        <input
                            type="search"
                            className="form-control"
                            placeholder="Search job title or company..."
                            value={search}
                            onChange={(event) => onSearchChange(event.target.value)}
                        />
                    </div>

                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary"></div>

                            <p className="text-muted mt-2">
                                Loading imported jobs...
                            </p>
                        </div>
                    ) : jobs.length > 0 ? (
                        <div className="table-responsive">
                            <table className="table align-middle">
                                <thead className="table-light">
                                    <tr>
                                        <th>Job Details</th>
                                        <th>Source</th>
                                        <th>Published</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {jobs.map((job) => (
                                        <tr key={job._id}>
                                            <td>
                                                <div className="fw-semibold">
                                                    {job.jobTitle}
                                                </div>

                                                <small className="text-muted">
                                                    {job.companyName || "Company not specified"}
                                                </small>

                                                <div className="small text-muted mt-1">
                                                    <i className="bi bi-geo-alt me-1"></i>
                                                    {job.location || "Location not specified"}
                                                </div>
                                            </td>

                                            <td>
                                                <span className="badge bg-primary bg-opacity-10 text-primary">
                                                    {job.source}
                                                </span>
                                            </td>

                                            <td>
                                                <small className="text-muted">
                                                    {formatDate(job.publishedAt)}
                                                </small>
                                            </td>

                                            <td>
                                                <div className="d-flex gap-2">
                                                    <button
                                                        className="btn btn-sm btn-outline-primary"
                                                        title="View details"
                                                        onClick={() => setSelectedJob(job)}
                                                    >
                                                        <i className="bi bi-eye"></i>
                                                    </button>

                                                    <button
                                                        className="btn btn-sm btn-outline-success"
                                                        title="Approve"
                                                        onClick={() => onApprove(job._id)}
                                                    >
                                                        <i className="bi bi-check-lg"></i>
                                                    </button>

                                                    <button
                                                        className="btn btn-sm btn-outline-danger"
                                                        title="Reject"
                                                        onClick={() => {
                                                            setRejectingJob(job);
                                                            setRejectionReason("");
                                                        }}
                                                    >
                                                        <i className="bi bi-x-lg"></i>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-5">
                            <i className="bi bi-inbox fs-1 text-muted"></i>

                            <h6 className="fw-semibold mt-3">
                                No pending jobs found
                            </h6>

                            <p className="text-muted mb-0">
                                Imported jobs awaiting review will appear here.
                            </p>
                        </div>
                    )}

                    {totalPages > 1 && (
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={onPageChange}
                        />
                    )}
                </div>
            </div>

            {/* Job Details Modal */}
            {selectedJob && (
                <div
                    className="modal show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
                >
                    <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
                        <div className="modal-content border-0 rounded-4">
                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">
                                    Imported Job Details
                                </h5>

                                <button
                                    className="btn-close"
                                    onClick={() => setSelectedJob(null)}
                                ></button>
                            </div>

                            <div className="modal-body p-4">
                                <h4 className="fw-bold">
                                    {selectedJob.jobTitle}
                                </h4>

                                <p className="text-muted">
                                    {selectedJob.companyName}
                                </p>

                                <div className="d-flex flex-wrap gap-3 small text-muted mb-4">
                                    <span>
                                        <i className="bi bi-geo-alt me-1"></i>
                                        {selectedJob.location}
                                    </span>

                                    <span>
                                        <i className="bi bi-briefcase me-1"></i>
                                        {selectedJob.employmentType}
                                    </span>

                                    <span>
                                        <i className="bi bi-globe me-1"></i>
                                        {selectedJob.source}
                                    </span>
                                </div>

                                <h6 className="fw-bold">
                                    Job Description
                                </h6>

                                <p style={{ whiteSpace: "pre-line", lineHeight: "1.7" }}>
                                    {selectedJob.jobDescription}
                                </p>

                                {selectedJob.jobRequirements && (
                                    <>
                                        <h6 className="fw-bold mt-4">
                                            Requirements
                                        </h6>

                                        <p style={{ whiteSpace: "pre-line" }}>
                                            {selectedJob.jobRequirements}
                                        </p>
                                    </>
                                )}

                                <div className="mt-4">
                                    <small className="text-muted d-block mb-2">
                                        Original Job Listing
                                    </small>

                                    <a
                                        href={selectedJob.sourceUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-decoration-none"
                                    >
                                        View original listing
                                        <i className="bi bi-box-arrow-up-right ms-2"></i>
                                    </a>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button
                                    className="btn btn-light"
                                    onClick={() => setSelectedJob(null)}
                                >
                                    Close
                                </button>

                                <button
                                    className="btn btn-outline-danger"
                                    onClick={() => {
                                        setRejectingJob(selectedJob);
                                        setRejectionReason("");
                                    }}
                                >
                                    Reject
                                </button>

                                <button
                                    className="btn btn-success"
                                    onClick={() => onApprove(selectedJob._id)}
                                >
                                    <i className="bi bi-check-circle me-2"></i>
                                    Approve Job
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Reject Job Modal */}
            {rejectingJob && (
                <div
                    className="modal show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
                >
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 rounded-4">
                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">
                                    Reject Job
                                </h5>

                                <button
                                    className="btn-close"
                                    onClick={() => setRejectingJob(null)}
                                ></button>
                            </div>

                            <div className="modal-body">
                                <p className="fw-semibold">
                                    {rejectingJob.jobTitle}
                                </p>

                                <label className="form-label">
                                    Reason for rejection
                                </label>

                                <textarea
                                    className="form-control"
                                    rows="3"
                                    placeholder="Explain why this job is being rejected..."
                                    value={rejectionReason}
                                    onChange={(event) =>
                                        setRejectionReason(event.target.value)
                                    }
                                ></textarea>
                            </div>

                            <div className="modal-footer">
                                <button
                                    className="btn btn-light"
                                    onClick={() => setRejectingJob(null)}
                                >
                                    Cancel
                                </button>

                                <button
                                    className="btn btn-danger"
                                    onClick={onReject}
                                >
                                    Confirm Rejection
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ScrapedJobs;
