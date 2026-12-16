
const ScraperOverview = ({
    stats,
    schedule,
    sources,
    running,
    updatingSource,
    onRunScraper,
    onToggleSource
}) => {
    const statistics = [
        {
            title: "Total Imported",
            value: stats.imported,
            icon: "bi-database",
            color: "#133458"
        },
        {
            title: "Pending Review",
            value: stats.pending,
            icon: "bi-clock-history",
            color: "#d99a16"
        },
        {
            title: "Approved",
            value: stats.approved,
            icon: "bi-check-circle",
            color: "#198754"
        },
        {
            title: "Rejected",
            value: stats.rejected,
            icon: "bi-x-circle",
            color: "#dc3545"
        }
    ];

    return (
        <>
            {/* Statistics */}
            <div className="row g-3 mb-4">
                {statistics.map((item, index) => (
                    <div className="col-6 col-lg-3" key={index}>
                        <div className="card border-0 shadow-sm rounded-4 h-100">
                            <div className="card-body p-3">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <span
                                        className="rounded-3 p-2"
                                        style={{
                                            backgroundColor: `${item.color}15`,
                                            color: item.color
                                        }}
                                    >
                                        <i className={`bi ${item.icon} fs-5`}></i>
                                    </span>
                                </div>

                                <h3 className="fw-bold mb-1">
                                    {item.value}
                                </h3>

                                <small className="text-muted">
                                    {item.title}
                                </small>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Automatic Scraping Schedule */}
            {schedule && (
                <div className="card border-0 shadow-sm mb-4">
                    <div className="card-body">
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                            <div>
                                <div className="d-flex align-items-center gap-2 mb-2">
                                    <i className="bi bi-calendar2-check text-primary fs-5"></i>
                                    <h5 className="mb-0">
                                        Automatic Scraping
                                    </h5>
                                </div>

                                <p className="text-muted mb-2">
                                    {schedule.frequency} · {schedule.timezone}
                                </p>

                                <div className="d-flex flex-wrap gap-2">
                                    {schedule.scheduledTimes.map((time) => (
                                        <span
                                            key={time}
                                            className="badge bg-light text-dark border px-3 py-2"
                                        >
                                            <i className="bi bi-clock me-1"></i>
                                            {time}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="text-md-end">
                                <small className="text-muted d-block mb-1">
                                    Next scheduled execution
                                </small>

                                <h5 className="text-primary mb-0">
                                    {schedule.nextRun
                                        ? new Date(schedule.nextRun).toLocaleString(
                                            "en-KE",
                                            {
                                                timeZone: "Africa/Nairobi",
                                                dateStyle: "medium",
                                                timeStyle: "short"
                                            }
                                        )
                                        : "Waiting for scheduler..."
                                    }
                                </h5>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Job Sources */}
            <div className="card border-0 shadow-sm rounded-4 mb-4">
                <div className="card-body p-4">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                        <div>
                            <h5 className="fw-bold mb-1">
                                Job Sources
                            </h5>

                            <small className="text-muted">
                                Manage connected external recruitment platforms.
                            </small>
                        </div>

                        <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-2">
                            {sources.length} Registered
                        </span>
                    </div>

                    {sources.length > 0 ? (
                        <div className="row g-3">
                            {sources.map((source) => (
                                <div className="col-md-6 col-xl-4" key={source._id}>
                                    <div className="border rounded-3 p-3 h-100">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <div className="d-flex align-items-center gap-2">
                                                <div
                                                    className="rounded-3 p-2"
                                                    style={{
                                                        backgroundColor: "#e8f0fa",
                                                        color: "#133458"
                                                    }}
                                                >
                                                    <i className="bi bi-rss fs-5"></i>
                                                </div>

                                                <div>
                                                    <h6 className="fw-bold mb-0">
                                                        {source.name}
                                                    </h6>

                                                    <small className="text-muted">
                                                        {source.accessMethod?.toUpperCase()}
                                                    </small>
                                                </div>
                                            </div>

                                            <span className={`badge ${
                                                source.isActive
                                                    ? "bg-success bg-opacity-10 text-success"
                                                    : "bg-secondary bg-opacity-10 text-secondary"
                                            }`}>
                                                {source.isActive ? "Active" : "Disabled"}
                                            </span>
                                        </div>

                                        <p className="text-muted small mb-2">
                                            {source.description || source.baseUrl}
                                        </p>

                                        <small className="text-muted d-block mb-3">
                                            Last run: {source.lastScrapedAt
                                                ? new Date(source.lastScrapedAt).toLocaleDateString("en-KE")
                                                : "Not available"}
                                        </small>

                                        {source.lastError && (
                                            <div className="alert alert-danger small py-2">
                                                {source.lastError}
                                            </div>
                                        )}

                                        <div className="d-flex gap-2">
                                            <button
                                                className={`btn btn-sm flex-fill ${
                                                    source.isActive
                                                        ? "btn-outline-danger"
                                                        : "btn-outline-success"
                                                }`}
                                                disabled={
                                                    updatingSource === source._id ||
                                                    running
                                                }
                                                onClick={() => onToggleSource(source)}
                                            >
                                                {updatingSource === source._id ? (
                                                    <>
                                                        <span className="spinner-border spinner-border-sm me-1"></span>
                                                        Updating...
                                                    </>
                                                ) : (
                                                    <>
                                                        <i className={`bi ${
                                                            source.isActive
                                                                ? "bi-pause-circle"
                                                                : "bi-play-circle"
                                                        } me-1`}></i>

                                                        {source.isActive ? "Disable" : "Enable"}
                                                    </>
                                                )}
                                            </button>

                                            <button
                                                className="btn btn-outline-primary btn-sm flex-fill"
                                                disabled={
                                                    !source.isActive ||
                                                    running ||
                                                    updatingSource === source._id
                                                }
                                                onClick={() => onRunScraper(source.name)}
                                            >
                                                <i className="bi bi-play-fill me-1"></i>
                                                Run Scraper
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-4">
                            <i className="bi bi-rss fs-1 text-muted"></i>

                            <p className="text-muted mt-2 mb-0">
                                No scraper sources registered yet.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default ScraperOverview;
