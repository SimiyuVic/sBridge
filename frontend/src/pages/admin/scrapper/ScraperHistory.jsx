
import Pagination from "../../../components/Pagination";

const ScraperHistory = ({
    runs,
    loading,
    total,
    currentPage,
    totalPages,
    onPageChange,
    onRefresh,
    formatDuration,
    formatDateTime
}) => {
    return (
        <div className="card border-0 shadow-sm rounded-4 mb-4">
            <div className="card-body p-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                    <div>
                        <h5 className="fw-bold mb-1">
                            <i className="bi bi-activity me-2 text-primary"></i>
                            Execution History
                        </h5>

                        <small className="text-muted">
                            Monitor automatic and manual scraper executions.
                        </small>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                        <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-2">
                            {total} Total Runs
                        </span>

                        <button
                            className="btn btn-outline-primary btn-sm"
                            onClick={onRefresh}
                            disabled={loading}
                        >
                            <i className={`bi ${loading ? "bi-arrow-repeat" : "bi-arrow-clockwise"
                                } me-1`}></i>
                            Refresh
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-5">
                        <div className="spinner-border text-primary"></div>

                        <p className="text-muted mt-2 mb-0">
                            Loading execution history...
                        </p>
                    </div>
                ) : runs.length > 0 ? (
                    <div className="table-responsive">
                        <table className="table align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>Source</th>
                                    <th>Trigger</th>
                                    <th>Status</th>
                                    <th>Jobs Found</th>
                                    <th>Imported</th>
                                    <th>Updated</th>
                                    <th>Errors</th>
                                    <th>Duration</th>
                                    <th>Started</th>
                                </tr>
                            </thead>

                            <tbody>
                                {runs.map((run) => (
                                    <tr key={run._id}>
                                        <td>
                                            <div className="fw-semibold">
                                                {run.source}
                                            </div>
                                        </td>

                                        <td>
                                            <span className={`badge ${run.trigger === "automatic"
                                                    ? "bg-info bg-opacity-10 text-info"
                                                    : "bg-secondary bg-opacity-10 text-secondary"
                                                }`}>
                                                <i className={`bi ${run.trigger === "automatic"
                                                        ? "bi-clock"
                                                        : "bi-person"
                                                    } me-1`}></i>
                                                {run.trigger}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`badge ${run.status === "completed"
                                                    ? "bg-success bg-opacity-10 text-success"
                                                    : run.status === "failed"
                                                        ? "bg-danger bg-opacity-10 text-danger"
                                                        : "bg-warning bg-opacity-10 text-warning"
                                                }`}>
                                                <i className={`bi ${run.status === "completed"
                                                        ? "bi-check-circle"
                                                        : run.status === "failed"
                                                            ? "bi-x-circle"
                                                            : "bi-arrow-repeat"
                                                    } me-1`}></i>
                                                {run.status}
                                            </span>
                                        </td>

                                        <td>{run.totalFound ?? 0}</td>

                                        <td className="text-success fw-semibold">
                                            {run.imported ?? 0}
                                        </td>

                                        <td>{run.updated ?? 0}</td>

                                        <td>
                                            <span className={`fw-semibold ${run.errorCount > 0
                                                    ? "text-danger"
                                                    : "text-muted"
                                                }`}>
                                                {run.errorCount ?? 0}
                                            </span>

                                            {run.errors?.length > 0 && (
                                                <button
                                                    className="btn btn-link btn-sm text-danger p-0 ms-2"
                                                    data-bs-toggle="collapse"
                                                    data-bs-target={`#run-errors-${run._id}`}
                                                    title="View errors"
                                                >
                                                    <i className="bi bi-eye"></i>
                                                </button>
                                            )}
                                        </td>

                                        <td>
                                            <small className="text-muted">
                                                {formatDuration(run.duration)}
                                            </small>
                                        </td>

                                        <td>
                                            <small className="text-muted">
                                                {formatDateTime(run.startedAt)}
                                            </small>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {/* Error Details */}
                        {runs.some((run) => run.errors?.length > 0) && (
                            <div className="mt-3">
                                {runs
                                    .filter((run) => run.errors?.length > 0)
                                    .map((run) => (
                                        <div
                                            className="collapse mb-3"
                                            id={`run-errors-${run._id}`}
                                            key={run._id}
                                        >
                                            <div className="alert alert-danger mb-0">
                                                <h6 className="fw-bold">
                                                    {run.source} - Execution Errors
                                                </h6>

                                                {run.errors.map((error, index) => (
                                                    <div
                                                        className="small mb-2"
                                                        key={index}
                                                    >
                                                        {error.jobTitle && (
                                                            <strong>
                                                                {error.jobTitle}:{" "}
                                                            </strong>
                                                        )}

                                                        {error.message}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="text-center py-5">
                        <i className="bi bi-clock-history fs-1 text-muted"></i>

                        <h6 className="fw-semibold mt-3">
                            No execution history yet
                        </h6>

                        <p className="text-muted mb-0">
                            Scraper executions will appear here once a scraper runs.
                        </p>
                    </div>
                )}

                {totalPages > 1 && (
                    <div className="mt-3">
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={onPageChange}
                        />
                    </div>
                )}
            </div>
        </div>
    );
};

export default ScraperHistory;
