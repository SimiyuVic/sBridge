
import { Link } from "react-router-dom";
import { MdWorkOutline, MdOutlineDescription } from "react-icons/md";
import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const JobSeekerdashboard = () => {
    const backendLink = useSelector((state) => state.prod.link);
    const [availableJobs, setAvailableJobs] = useState(0);
    const [applications, setApplications] = useState([]);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const [jobsResponse, applicationsResponse] = await Promise.all([
                    axios.get(`${backendLink}/api/v1/jobseeker/all-jobs`, { withCredentials: true }),
                    axios.get(`${backendLink}/api/v1/jobseeker/applications`, { withCredentials: true })
                ]);
                setAvailableJobs((jobsResponse.data.jobs || []).length);
                setApplications(applicationsResponse.data.applications || []);
            } catch (error) {
                console.error("Could not load job seeker dashboard data");
            }
        };
        fetchDashboardData();
    }, [backendLink]);

    const statusCounts = applications.reduce((counts, application) => {
        const status = application.status || "pending";
        counts[status] = (counts[status] || 0) + 1;
        return counts;
    }, {});
    const statusData = [
        { name: "Pending", value: statusCounts.pending || 0, color: "#f59e0b" },
        { name: "Reviewed", value: statusCounts.reviewed || 0, color: "#0ea5e9" },
        { name: "Shortlisted", value: statusCounts.shortlisted || 0, color: "#4f46e5" },
        { name: "Accepted", value: statusCounts.accepted || 0, color: "#10b981" },
        { name: "Rejected", value: statusCounts.rejected || 0, color: "#ef4444" }
    ].filter((item) => item.value > 0);
    return (
        <div className="p-3">
            <div className="mb-4">
                <h3 className="fw-bold mb-1">My Dashboard</h3>
                <p className="text-muted mb-0">
                    Welcome back! Find opportunities and track your applications.
                </p>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-md-6">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4 d-flex align-items-center gap-3">
                            <div className="rounded-4 p-3" style={{ background: "#edf4ff", color: "#4f46e5" }}>
                                <MdWorkOutline size={30} />
                            </div>
                            <div>
                                <p className="text-muted mb-1">Available jobs</p>
                                <h3 className="fw-bold mb-0">{availableJobs}</h3>
                                <small className="text-muted">Explore new opportunities</small>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-6">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4 d-flex align-items-center gap-3">
                            <div className="rounded-4 p-3" style={{ background: "#ecfdf5", color: "#10b981" }}>
                                <MdOutlineDescription size={30} />
                            </div>
                            <div>
                                <p className="text-muted mb-1">My applications</p>
                                <h3 className="fw-bold mb-0">{applications.length}</h3>
                                <small className="text-muted">Applications submitted</small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-lg-7">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-1">Application progress</h5>
                            <p className="text-muted small mb-3">Current status across all submissions</p>
                            {statusData.length > 0 ? (
                                <div style={{ height: 250 }}>
                                    <ResponsiveContainer>
                                        <PieChart>
                                            <Pie
                                                data={statusData}
                                                dataKey="value"
                                                nameKey="name"
                                                innerRadius={62}
                                                outerRadius={92}
                                                paddingAngle={4}
                                            >
                                                {statusData.map((item) => (
                                                    <Cell key={item.name} fill={item.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div className="text-center text-muted py-5">
                                    Your application status chart will appear after you apply.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                <div className="col-lg-5">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-3">Status breakdown</h5>
                            {statusData.length > 0 ? statusData.map((item) => (
                                <div className="d-flex align-items-center justify-content-between py-2 border-bottom" key={item.name}>
                                    <span className="d-flex align-items-center gap-2 small">
                                        <span className="rounded-circle" style={{ width: 8, height: 8, background: item.color }} />
                                        {item.name}
                                    </span>
                                    <strong>{item.value}</strong>
                                </div>
                            )) : (
                                <p className="text-muted small mb-0">No applications submitted yet.</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="border rounded-3 p-3 mb-4">
                <h5 className="fw-semibold mb-2">Quick Actions</h5>
                <p className="text-muted mb-3">
                    Take the next step in your job search.
                </p>

                <div className="d-flex flex-wrap gap-2">
                    <Link
                        to="/all-jobs"
                        className="btn btn-sm text-white"
                        style={{ backgroundColor: "#3368A0" }}
                    >
                        <MdWorkOutline size={18} className="me-1" />
                        Browse Jobs
                    </Link>

                    <Link
                        to="/job-seeker/applications"
                        className="btn btn-sm btn-outline-secondary"
                    >
                        <MdOutlineDescription size={18} className="me-1" />
                        My Applications
                    </Link>
                </div>
            </div>

            <div className="border rounded-3 p-3">
                <h5 className="fw-semibold mb-2">Job Search Tips</h5>
                <p className="text-muted mb-0">
                    Check new opportunities regularly, apply for jobs that match
                    your skills, and keep track of your application progress.
                </p>
            </div>
        </div>
    );
};

export default JobSeekerdashboard;