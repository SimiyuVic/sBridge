import { useEffect, useState } from "react";
import JobCards from "../components/JobCards";
import axios from "axios";
import { useSelector } from "react-redux";
import {
    FaBriefcase,
    FaSearch,
    FaMapMarkerAlt,
    FaTimes,
    FaArrowLeft,
    FaArrowRight,
    FaWifi
} from "react-icons/fa";
import Pagination from "../components/Pagination";


const AllJobs = () => {

    const backendLink = useSelector((state)=>state.prod.link);
    const [search, setSearch] = useState("");
    const [location, setLocation] = useState("");
    const [employmentFilter, setEmploymentFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

   //fetch jobs
   useEffect(() => {
    let isMounted = true;

    const fetchJobs = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await axios.get(`${backendLink}/api/v1/jobseeker/all-jobs`, {
                withCredentials: true
            });
            if (isMounted) {
                setJobs(response?.data?.jobs || []);
            }
        }
        catch (fetchError) {
            if (isMounted) {
                setError(
                    fetchError.response?.data?.message ||
                    "We could not load jobs right now. Please check your connection and try again."
                );
            }
        }
        finally {
            if (isMounted) {
                setLoading(false);
            }
        }
    };

    fetchJobs();

    return () => {
        isMounted = false;
    };
   }, [backendLink]);

    

    // Number of jobs to display on each page
    const jobsPerPage = 6;

    // Filter jobs
    const filteredJobs = jobs.filter((job) => {
        const companyName = job.companyName?.toLowerCase() || "";
        const jobTitle = job.jobTitle?.toLowerCase() || "";
        const jobLocation = job.location?.toLowerCase() || "";
        const searchTerm = search.trim().toLowerCase();
        const locationTerm = location.trim().toLowerCase();
        const matchesEmployment =
            employmentFilter === "all" ||
            job.employmentType?.toLowerCase() === employmentFilter.toLowerCase();

        const searchMatch =
            companyName.includes(searchTerm) ||
            jobTitle.includes(searchTerm);

        const locationMatch =
            jobLocation.includes(locationTerm);
        return searchMatch && locationMatch && matchesEmployment;
    });

    // Calculate indexes for pagination
    const indexOfLastJob = currentPage * jobsPerPage;
    const indexOfFirstJob = indexOfLastJob - jobsPerPage;
    // Get only the jobs for the current page
    const currentJobs = filteredJobs.slice(
        indexOfFirstJob,
        indexOfLastJob
    );

    // Calculate total number of pages
    const totalPages = Math.ceil(
        filteredJobs.length / jobsPerPage
    );

    // Go to next page
    const nextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
        }
    };

    // Go to previous page
    const previousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
        }
    };

    const clearFilters = () => {
        setSearch("");
        setLocation("");
        setEmploymentFilter("all");
        setCurrentPage(1);
    };

    const retryFetch = () => {
        setLoading(true);
        setError("");
        axios.get(`${backendLink}/api/v1/jobseeker/all-jobs`, {
            withCredentials: true
        })
            .then((response) => setJobs(response?.data?.jobs || []))
            .catch((fetchError) => setError(
                fetchError.response?.data?.message ||
                "We could not load jobs right now. Please check your connection and try again."
            ))
            .finally(() => setLoading(false));
    };

    return (
        <main className="bg-light min-vh-100">
            <section className="border-bottom bg-white">
                <div className="container">
                    <div className="py-4 py-md-5">
                        <p className="text-primary fw-bold small mb-2">Explore opportunities</p>
                        <h1 className="h2 fw-bold mb-2">Find work that matches your direction</h1>
                        <p className="text-muted mb-0">
                            Search published roles, compare requirements, and prepare your application.
                        </p>
                    </div>
                </div>
            </section>

            <div className="container py-4">
                <div className="row g-4">
                    <aside className="col-lg-3">
                        <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                            <div className="card-header bg-white border-0 px-4 pt-4 pb-2">
                                <h2 className="h6 fw-bold mb-0">Search jobs</h2>
                            </div>
                            <div className="card-body p-4">
                                <form onSubmit={(event) => event.preventDefault()}>
                                    <div className="mb-3">
                                        <label htmlFor="job-search" className="form-label small fw-semibold">
                                            Job title or company
                                        </label>
                                        <div className="input-group">
                                            <span className="input-group-text bg-white border-end-0">
                                                <FaSearch className="text-primary" />
                                            </span>
                                            <input
                                                id="job-search"
                                                type="search"
                                                placeholder="e.g. Developer"
                                                className="form-control border-start-0 ps-1"
                                                value={search}
                                                onChange={(event) => {
                                                    setSearch(event.target.value);
                                                    setCurrentPage(1);
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <label htmlFor="job-location" className="form-label small fw-semibold">
                                            Location
                                        </label>
                                        <div className="input-group">
                                            <span className="input-group-text bg-white border-end-0">
                                                <FaMapMarkerAlt className="text-primary" />
                                            </span>
                                            <input
                                                id="job-location"
                                                type="search"
                                                placeholder="e.g. Nairobi"
                                                className="form-control border-start-0 ps-1"
                                                value={location}
                                                onChange={(event) => {
                                                    setLocation(event.target.value);
                                                    setCurrentPage(1);
                                                }}
                                            />
                                        </div>
                                    </div>
                                    <div className="mb-4">
                                        <label htmlFor="employment-filter" className="form-label small fw-semibold">
                                            Employment type
                                        </label>
                                        <select
                                            id="employment-filter"
                                            className="form-select"
                                            value={employmentFilter}
                                            onChange={(event) => {
                                                setEmploymentFilter(event.target.value);
                                                setCurrentPage(1);
                                            }}
                                        >
                                            <option value="all">All types</option>
                                            <option value="Full-time">Full-time</option>
                                            <option value="Part-time">Part-time</option>
                                            <option value="Contract">Contract</option>
                                            <option value="Internship">Internship</option>
                                            <option value="Temporary">Temporary</option>
                                        </select>
                                    </div>

                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary w-100"
                                        onClick={clearFilters}
                                        disabled={!search && !location}
                                    >
                                        <FaTimes className="me-2" />
                                        Clear filters
                                    </button>
                                </form>
                            </div>
                        </div>
                    </aside>

                    <section className="col-lg-9" aria-live="polite">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                            <div>
                                <h2 className="h5 fw-bold mb-1">Available jobs</h2>
                                <p className="text-muted small mb-0">
                                    {loading
                                        ? "Finding opportunities..."
                                        : `${filteredJobs.length} ${filteredJobs.length === 1 ? "job" : "jobs"} found`}
                                </p>
                            </div>
                        </div>

                        {loading ? (
                            <div className="row g-3" aria-label="Loading job listings">
                                {[1, 2, 3, 4, 5, 6].map((item) => (
                                    <div className="col-md-6 col-xl-4" key={item}>
                                        <div className="card border-0 shadow-sm rounded-4 p-3" aria-hidden="true">
                                            <div className="placeholder-glow">
                                                <span className="placeholder col-7 rounded mb-3"></span>
                                                <span className="placeholder col-5 rounded mb-4"></span>
                                                <span className="placeholder col-12 rounded mb-2"></span>
                                                <span className="placeholder col-9 rounded mb-4"></span>
                                                <span className="placeholder col-4 rounded py-2"></span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : error ? (
                            <div className="card border-0 shadow-sm rounded-4 text-center p-4 p-md-5">
                                <div className="mx-auto bg-danger bg-opacity-10 text-danger rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: 64, height: 64 }}>
                                    <FaWifi size={26} />
                                </div>
                                <h3 className="h5 fw-bold">The jobs could not be loaded</h3>
                                <p className="text-muted mb-4 mx-auto" style={{ maxWidth: 480 }}>
                                    {error}
                                </p>
                                <button type="button" className="btn btn-primary px-4" onClick={retryFetch}>
                                    Try again
                                </button>
                            </div>
                        ) : filteredJobs.length === 0 ? (
                            <div className="card border-0 shadow-sm rounded-4 text-center p-4 p-md-5">
                                <div className="mx-auto bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: 64, height: 64 }}>
                                    <FaBriefcase size={26} />
                                </div>
                                <h3 className="h5 fw-bold">
                                    {jobs.length === 0 ? "No jobs are available yet" : "No matching jobs found"}
                                </h3>
                                <p className="text-muted mb-4 mx-auto" style={{ maxWidth: 480 }}>
                                    {jobs.length === 0
                                        ? "New opportunities will appear here soon. Please check back later."
                                        : "Try a different job title or location to widen your search."}
                                </p>
                                {jobs.length > 0 && (
                                    <button type="button" className="btn btn-primary px-4" onClick={clearFilters}>
                                        Clear filters
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                <JobCards allJobs={currentJobs} />

                                <Pagination
                                    currentPage={currentPage}
                                    totalPages={totalPages}
                                    onPageChange={(page) => {
                                        if (page >= 1 && page <= totalPages) setCurrentPage(page);
                                    }}
                                />
                            </>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
};

export default AllJobs;