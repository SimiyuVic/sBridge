import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import JobCards from "../../../components/JobCards";
import { FaBriefcase, FaWifi } from "react-icons/fa";
import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";

const JobSection = () => {

    const backendLink = useSelector((state) => state.prod.link);
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchJobs = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await axios.get(
                `${backendLink}/api/v1/jobseeker/all-jobs`,
                { withCredentials: true }
            );
            setJobs(response.data.jobs || []);
        } catch (fetchError) {
            setError(
                fetchError.response?.data?.message ||
                "The latest jobs could not be loaded right now."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchJobs();
    }, [backendLink]);

    return (
        <section className="py-4">
            <div className="container">
                <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                    <div>
                        <h2 className="h3 fw-bold mb-1">Latest job vacancies</h2>
                        <p className="text-muted mb-0">
                            Explore current roles and find your next position.
                        </p>
                    </div>
                    {!loading && !error && jobs.length > 0 && (
                        <Link to="/all-jobs" className="btn btn-outline-primary btn-sm">
                            View all jobs
                            <FaArrowRight className="ms-2" />
                        </Link>
                    )}
                </div>

                {loading && (
                    <div className="row g-3" aria-label="Loading latest jobs">
                        {[1, 2, 3].map((item) => (
                            <div className="col-md-6 col-lg-4" key={item}>
                                <div className="card border-0 shadow-sm rounded-4 p-4 placeholder-glow">
                                    <span className="placeholder col-5 rounded mb-3"></span>
                                    <span className="placeholder col-8 rounded mb-2"></span>
                                    <span className="placeholder col-12 rounded mb-2"></span>
                                    <span className="placeholder col-6 rounded"></span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!loading && error && (
                    <div className="card border-0 shadow-sm rounded-4 text-center p-4">
                        <FaWifi className="text-danger fs-3 mb-3" />
                        <h6 className="fw-bold">Latest jobs could not be loaded</h6>
                        <p className="text-muted small mb-3">{error}</p>
                        <button type="button" className="btn btn-primary" onClick={fetchJobs}>
                            Try again
                        </button>
                    </div>
                )}

                {!loading && !error && jobs.length === 0 && (
                    <div className="card border-0 shadow-sm rounded-4 text-center p-4">
                        <FaBriefcase className="text-primary fs-2 mb-3" />
                        <h6 className="fw-bold">No jobs available yet</h6>
                        <p className="text-muted small mb-0">
                            New opportunities will appear here soon.
                        </p>
                    </div>
                )}

                {!loading && !error && jobs.length > 0 && (
                    <JobCards allJobs={jobs.slice(0, 6)} />
                )}
            </div>
        </section>
    );
}

export default JobSection;