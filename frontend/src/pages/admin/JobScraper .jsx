
import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";

import ScraperOverview from "./scrapper/ScraperOverview";
import ScraperHistory from "./scrapper/ScraperHistory";
import ScrapedJobs from "./scrapper/ScrapedJobs";

const JobScrapper = () => {

    const backendLink = useSelector((state) => state.prod.link);

    // Dashboard states
    const [sources, setSources] = useState([]);
    const [runs, setRuns] = useState([]);
    const [jobs, setJobs] = useState([]);

    const [stats, setStats] = useState({
        imported: 0,
        pending: 0,
        approved: 0,
        rejected: 0
    });

    const [schedule, setSchedule] = useState(null);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [running, setRunning] = useState(false);
    const [updatingSource, setUpdatingSource] = useState(null);

    // History pagination
    const [historyPage, setHistoryPage] = useState(1);
    const [historyTotalPages, setHistoryTotalPages] = useState(1);
    const [historyTotal, setHistoryTotal] = useState(0);

    const historyPerPage = 10;

    // Jobs pagination and search
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalJobs, setTotalJobs] = useState(0);

    const jobsPerPage = 10;

    // Job modals
    const [selectedJob, setSelectedJob] = useState(null);
    const [rejectingJob, setRejectingJob] = useState(null);
    const [rejectionReason, setRejectionReason] = useState("");


    // Fetch scraper sources
    const fetchSources = useCallback(async () => {
        try {
            const response = await axios.get(
                `${backendLink}/api/v1/admin/scrapper/sources`,
                { withCredentials: true }
            );

            setSources(response.data.sources || []);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to fetch scraper sources"
            );
        }
    }, [backendLink]);


    // Fetch scraper execution history
    const fetchScraperHistory = useCallback(async () => {
        try {
            setHistoryLoading(true);

            const response = await axios.get(
                `${backendLink}/api/v1/admin/scrapper/history`,
                {
                    params: {
                        page: historyPage,
                        limit: historyPerPage
                    },
                    withCredentials: true
                }
            );

            setRuns(response.data.runs || []);
            setHistoryTotal(response.data.pagination?.total || 0);
            setHistoryTotalPages(
                response.data.pagination?.totalPages || 1
            );

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to fetch scraper execution history"
            );
        } finally {
            setHistoryLoading(false);
        }
    }, [backendLink, historyPage]);


    // Fetch dashboard statistics
    const fetchStats = useCallback(async () => {
        try {
            const statuses = [
                "pending_review",
                "approved",
                "rejected"
            ];

            const responses = await Promise.all(
                statuses.map((status) =>
                    axios.get(
                        `${backendLink}/api/v1/admin/scraped-jobs`,
                        {
                            params: {
                                status,
                                page: 1,
                                limit: 1
                            },
                            withCredentials: true
                        }
                    )
                )
            );

            const pending = responses[0].data.total || 0;
            const approved = responses[1].data.total || 0;
            const rejected = responses[2].data.total || 0;

            setStats({
                imported: pending + approved + rejected,
                pending,
                approved,
                rejected
            });

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to fetch scraper statistics"
            );
        }
    }, [backendLink]);


    // Fetch imported jobs
    const fetchJobs = useCallback(async () => {
        try {
            setLoading(true);

            const response = await axios.get(
                `${backendLink}/api/v1/admin/scraped-jobs`,
                {
                    params: {
                        status: "pending_review",
                        page: currentPage,
                        limit: jobsPerPage,
                        search: search.trim() || undefined
                    },
                    withCredentials: true
                }
            );

            setJobs(response.data.jobs || []);
            setTotalJobs(response.data.total || 0);
            setTotalPages(response.data.pages || 1);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to fetch imported jobs"
            );
        } finally {
            setLoading(false);
        }
    }, [backendLink, currentPage, search]);


    // Fetch scraper schedule
    const fetchSchedule = useCallback(async () => {
        try {
            const response = await axios.get(
                `${backendLink}/api/v1/admin/scrapper/schedule`,
                { withCredentials: true }
            );

            setSchedule(response.data.schedule);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to fetch scraper schedule"
            );
        }
    }, [backendLink]);


    // Refresh dashboard data
    const refreshDashboard = useCallback(() => {
        fetchSources();
        fetchStats();
        fetchJobs();
        fetchScraperHistory();
        fetchSchedule();
    }, [
        fetchSources,
        fetchStats,
        fetchJobs,
        fetchScraperHistory,
        fetchSchedule
    ]);

    useEffect(() => {
        refreshDashboard();
    }, [refreshDashboard]);


    // Run a specific scraper
    const handleRunScraper = async (sourceName) => {
        try {
            setRunning(true);

            const response = await axios.post(
                `${backendLink}/api/v1/admin/scrapper/run/${encodeURIComponent(sourceName)}`,
                {},
                { withCredentials: true }
            );

            const result = response.data.result;

            toast.success(
                `${sourceName}: ${result.imported} new jobs imported`
            );

            refreshDashboard();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to run scraper"
            );
        } finally {
            setRunning(false);
        }
    };


    // Run all active scrapers
    const handleRunAll = async () => {
        try {
            setRunning(true);

            const response = await axios.post(
                `${backendLink}/api/v1/admin/scrapper/run-all`,
                {},
                { withCredentials: true }
            );

            const results = response.data.results || [];

            const imported = results.reduce(
                (total, result) => total + (result.imported || 0),
                0
            );

            toast.success(
                `Scraping completed. ${imported} new jobs imported.`
            );

            refreshDashboard();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to run scrapers"
            );
        } finally {
            setRunning(false);
        }
    };


    // Activate or deactivate a scraper source
    const handleToggleSource = async (source) => {
        const newStatus = !source.isActive;

        if (!newStatus) {
            const confirmed = window.confirm(
                `Are you sure you want to disable ${source.name}? Automatic and manual scraping will be unavailable.`
            );

            if (!confirmed) return;
        }

        try {
            setUpdatingSource(source._id);

            const response = await axios.patch(
                `${backendLink}/api/v1/admin/scrapper/sources/${source._id}/status`,
                {
                    isActive: newStatus
                },
                { withCredentials: true }
            );

            setSources((previousSources) =>
                previousSources.map((item) =>
                    item._id === source._id
                        ? response.data.source
                        : item
                )
            );

            toast.success(response.data.message);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                `Failed to ${newStatus ? "activate" : "deactivate"} scraper`
            );
        } finally {
            setUpdatingSource(null);
        }
    };


    // Approve imported job
    const handleApprove = async (jobId) => {
        try {
            await axios.patch(
                `${backendLink}/api/v1/admin/scraped-jobs/${jobId}/approve`,
                {},
                { withCredentials: true }
            );

            toast.success("Job approved successfully");

            setSelectedJob(null);

            refreshDashboard();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to approve job"
            );
        }
    };


    // Reject imported job
    const handleReject = async () => {
        if (!rejectingJob) return;

        try {
            await axios.patch(
                `${backendLink}/api/v1/admin/scraped-jobs/${rejectingJob._id}/reject`,
                {
                    rejectionReason: rejectionReason.trim()
                },
                { withCredentials: true }
            );

            toast.success("Job rejected successfully");

            setRejectingJob(null);
            setRejectionReason("");
            setSelectedJob(null);

            refreshDashboard();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to reject job"
            );
        }
    };


    // Format dates
    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-KE", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };


    // Format date and time
    const formatDateTime = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-KE", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };


    // Format execution duration
    const formatDuration = (duration) => {
        if (duration === undefined || duration === null) {
            return "—";
        }

        if (duration < 1000) {
            return `${duration} ms`;
        }

        const seconds = Math.floor(duration / 1000);

        if (seconds < 60) {
            return `${seconds}s`;
        }

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return `${minutes}m ${remainingSeconds}s`;
    };


    return (
        <div className="p-3">

            {/* Page Header */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h3 className="fw-bold mb-1">
                        Job Scraper
                    </h3>

                    <p className="text-muted mb-0">
                        Discover, import and manage external job opportunities.
                    </p>
                </div>

                <button
                    className="btn text-white px-4"
                    style={{ backgroundColor: "#133458" }}
                    onClick={handleRunAll}
                    disabled={running}
                >
                    {running ? (
                        <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Running...
                        </>
                    ) : (
                        <>
                            <i className="bi bi-arrow-repeat me-2"></i>
                            Run All Scrapers
                        </>
                    )}
                </button>
            </div>


            {/* Scraper Overview */}
            <ScraperOverview
                stats={stats}
                schedule={schedule}
                sources={sources}
                running={running}
                updatingSource={updatingSource}
                onRunScraper={handleRunScraper}
                onToggleSource={handleToggleSource}
            />


            {/* Execution History */}
            <ScraperHistory
                runs={runs}
                loading={historyLoading}
                total={historyTotal}
                currentPage={historyPage}
                totalPages={historyTotalPages}
                onPageChange={setHistoryPage}
                onRefresh={fetchScraperHistory}
                formatDuration={formatDuration}
                formatDateTime={formatDateTime}
            />


            {/* Imported Jobs */}
            <ScrapedJobs
                jobs={jobs}
                loading={loading}
                search={search}
                onSearchChange={(value) => {
                    setSearch(value);
                    setCurrentPage(1);
                }}
                totalJobs={totalJobs}
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                selectedJob={selectedJob}
                setSelectedJob={setSelectedJob}
                rejectingJob={rejectingJob}
                setRejectingJob={setRejectingJob}
                rejectionReason={rejectionReason}
                setRejectionReason={setRejectionReason}
                onApprove={handleApprove}
                onReject={handleReject}
                formatDate={formatDate}
            />

        </div>
    );
};

export default JobScrapper;
