import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import JobCards from "../../../components/JobCards";
import { FaBriefcase, FaWifi } from "react-icons/fa";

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
                <h4 className="text-center fw-bold mb-2">
                    Latest <span className="border-bottom border-3 border-primary pb-1">Job</span> Vacancies
                </h4>
                <p className="text-muted text-center mb-4">
                    Explore current opportunities and find your next role.
                </p>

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