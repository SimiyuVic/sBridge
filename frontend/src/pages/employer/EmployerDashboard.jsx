import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import toast from "react-hot-toast";
import { FaDownload } from "react-icons/fa";
import { jsPDF } from "jspdf";
import {
    Bar,
    BarChart,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip
} from "recharts";


const EmployerDashboard = () => {

    const [allData, setAllData] = useState(null);
    const [generatingReport, setGeneratingReport] = useState(false);
    //console.log(allData);
    const backendLink = useSelector((state) => state.prod.link);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get(`${backendLink}/api/v1/employer/dashboard-data`, {
                    withCredentials: true
                });

                setAllData(response.data.allJobs);
            }
            catch (error) {
                toast.error(error.response.data.message);
            }
        }
        fetchData();
    }, [backendLink]);

    const generateReport = async () => {
        try {
            setGeneratingReport(true);
            const [jobsResponse, applicantsResponse] = await Promise.all([
                axios.get(`${backendLink}/api/v1/employer/fetch-jobs`, {
                    withCredentials: true
                }),
                axios.get(`${backendLink}/api/v1/employer/applicants`, {
                    withCredentials: true
                })
            ]);

            const jobs = jobsResponse.data.jobs || [];
            const applications = applicantsResponse.data.applications || [];
            const pdf = new jsPDF();
            let y = 18;

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(18);
            pdf.text("SkillBridge Employer Report", 14, y);
            y += 10;

            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(10);
            pdf.text(`Generated: ${new Date().toLocaleString()}`, 14, y);
            y += 12;

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(12);
            pdf.text("Summary", 14, y);
            y += 8;
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(10);
            pdf.text(`Posted jobs: ${jobs.length}`, 14, y);
            y += 6;
            pdf.text(`Applications: ${applications.length}`, 14, y);
            y += 10;

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(12);
            pdf.text("Posted Jobs", 14, y);
            y += 8;
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);

            if (!jobs.length) {
                pdf.text("No jobs posted.", 14, y);
                y += 8;
            } else {
                jobs.forEach((job, index) => {
                    if (y > 270) {
                        pdf.addPage();
                        y = 18;
                    }
                    const status = job.paymentStatus === "paid" && job.isPublished
                        ? "Published"
                        : "Not published";
                    pdf.text(`${index + 1}. ${job.jobTitle || "Untitled job"}`, 14, y);
                    y += 5;
                    pdf.text(`Location: ${job.location || "-"} | Status: ${status}`, 18, y);
                    y += 8;
                });
            }

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(12);
            pdf.text("Applications", 14, y);
            y += 8;
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);

            if (!applications.length) {
                pdf.text("No applications received.", 14, y);
            } else {
                applications.forEach((application, index) => {
                    if (y > 270) {
                        pdf.addPage();
                        y = 18;
                    }
                    pdf.text(
                        `${index + 1}. ${application.applicant?.fullname || "Unknown applicant"} - ${application.job?.jobTitle || "Unknown job"}`,
                        14,
                        y
                    );
                    y += 5;
                    pdf.text(
                        `Status: ${application.status || "pending"} | Applied: ${application.createdAt ? new Date(application.createdAt).toLocaleDateString() : "-"}`,
                        18,
                        y
                    );
                    y += 8;
                });
            }

            pdf.save(`skillbridge-employer-report-${new Date().toISOString().slice(0, 10)}.pdf`);
            toast.success("Employer report downloaded");
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not generate the report");
        } finally {
            setGeneratingReport(false);
        }
    };

    return (
        <div className="p-3">
            <div className="mb-4">
                <h3 className="fw-bold mb-1">Employer Dashboard</h3>
                <p className="text-muted mb-0">
                    Welcome back! Manage your job postings and candidates.
                </p>
            </div>

            <div className="row g-3 mb-4">
                {[
                    ["Posted jobs", allData?.jobData, "#4f46e5"],
                    ["Applications", allData?.applicantCount, "#0ea5e9"],
                    ["Active jobs", allData?.activeJobs, "#10b981"]
                ].map(([label, value, color]) => (
                    <div className="col-md-4" key={label}>
                        <div className="card border-0 shadow-sm rounded-4 h-100">
                            <div className="card-body p-4 d-flex justify-content-between align-items-start">
                                <div>
                                    <p className="text-muted small mb-1">{label}</p>
                                    <h2 className="fw-bold mb-0">{value ?? "--"}</h2>
                                </div>
                                <span
                                    className="rounded-circle"
                                    style={{ width: 12, height: 12, background: color, boxShadow: `0 0 0 7px ${color}18` }}
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="row g-3 mb-4">
                <div className="col-lg-8">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-1">Hiring overview</h5>
                            <p className="text-muted small mb-3">Your current recruiting pipeline</p>
                            <div style={{ height: 240 }}>
                                <ResponsiveContainer>
                                    <BarChart data={[
                                        { name: "Jobs", value: allData?.jobData || 0 },
                                        { name: "Active", value: allData?.activeJobs || 0 },
                                        { name: "Applicants", value: allData?.applicantCount || 0 }
                                    ]}>
                                        <Tooltip />
                                        <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                                            <Cell fill="#4f46e5" />
                                            <Cell fill="#10b981" />
                                            <Cell fill="#0ea5e9" />
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-lg-4">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-1">Jobs health</h5>
                            <p className="text-muted small mb-3">Published vs unfilled</p>
                            <div style={{ height: 170 }}>
                                <ResponsiveContainer>
                                    <PieChart>
                                        <Pie
                                            data={[
                                                { name: "Active", value: allData?.activeJobs || 0 },
                                                { name: "Other", value: Math.max((allData?.jobData || 0) - (allData?.activeJobs || 0), 0) }
                                            ]}
                                            dataKey="value"
                                            innerRadius={48}
                                            outerRadius={72}
                                            paddingAngle={4}
                                        >
                                            <Cell fill="#10b981" />
                                            <Cell fill="#dbe4ef" />
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="d-flex justify-content-between small">
                                <span className="text-muted">Applications per active job</span>
                                <strong>
                                    {allData?.activeJobs
                                        ? (allData.applicantCount / allData.activeJobs).toFixed(1)
                                        : "0"}
                                </strong>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="border rounded-3 p-3">
                <h5 className="fw-semibold mb-2">Quick Overview</h5>
                <p className="text-muted mb-3">
                    Keep your listings updated and review applications to find
                    suitable candidates for your opportunities.
                </p>

                <div className="d-flex flex-wrap gap-2">
                    <a
                        href="/employer/post-job"
                        className="btn btn-sm text-white"
                        style={{ backgroundColor: "#3368A0" }}
                    >
                        Post a Job
                    </a>

                    <a
                        href="/employer/applicants"
                        className="btn btn-sm btn-outline-secondary"
                    >
                        View Applicants
                    </a>

                    <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={generateReport}
                        disabled={generatingReport}
                    >
                        {generatingReport ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                Generating...
                            </>
                        ) : (
                            <>
                                <FaDownload className="me-2" />
                                Download report
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default EmployerDashboard;
