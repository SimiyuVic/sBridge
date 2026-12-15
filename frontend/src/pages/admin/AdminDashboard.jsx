import axios from "axios";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { FaDownload, FaRobot } from "react-icons/fa";
import { jsPDF } from "jspdf";

const AdminDashboard = () => {

    const [datas, setData] = useState([]);
    const [generatingReport, setGeneratingReport] = useState(false);
    const [aiBrief, setAiBrief] = useState("");
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState("");
    const backendLink = useSelector((state) => state.prod.link);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get(`${backendLink}/api/v1/admin/dashboard`, {
                    withCredentials: true
                });

                setData(response?.data);

                //console.log(response.data);
            }
            catch (error) {
                toast.error(error?.response.data.message || "Cannot fetch details");
            }
        }
        fetchData();
    }, [backendLink])

    const generateReport = async () => {
        try {
            setGeneratingReport(true);
            const [dashboardResponse, usersResponse] = await Promise.all([
                axios.get(`${backendLink}/api/v1/admin/dashboard`, {
                    withCredentials: true
                }),
                axios.get(`${backendLink}/api/v1/admin/all-users`, {
                    withCredentials: true
                })
            ]);

            const summary = dashboardResponse.data;
            const { employers = [], jobSeeker = [] } =
                usersResponse.data.allUsers || {};

            const pdf = new jsPDF();
            let y = 18;

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(18);
            pdf.text("SkillBridge Admin Report", 14, y);
            y += 10;

            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(10);
            pdf.text(`Generated: ${new Date().toLocaleString()}`, 14, y);
            y += 12;

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(12);
            pdf.text("Platform Summary", 14, y);
            y += 8;
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(10);
            pdf.text(`Posted jobs: ${summary.jobData ?? 0}`, 14, y);
            y += 6;
            pdf.text(`Employers: ${summary.employerData ?? employers.length}`, 14, y);
            y += 6;
            pdf.text(`Job seekers: ${summary.userData ?? jobSeeker.length}`, 14, y);
            y += 12;

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(12);
            pdf.text("Registered Employers", 14, y);
            y += 8;
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);

            if (!employers.length) {
                pdf.text("No employers registered.", 14, y);
                y += 10;
            } else {
                employers.forEach((employer, index) => {
                    if (y > 270) {
                        pdf.addPage();
                        y = 18;
                    }
                    pdf.text(
                        `${index + 1}. ${employer.fullname || "Unknown"} - ${employer.email || "-"}`,
                        14,
                        y
                    );
                    y += 7;
                });
            }

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(12);
            pdf.text("Registered Job Seekers", 14, y);
            y += 8;
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);

            if (!jobSeeker.length) {
                pdf.text("No job seekers registered.", 14, y);
            } else {
                jobSeeker.forEach((seeker, index) => {
                    if (y > 270) {
                        pdf.addPage();
                        y = 18;
                    }
                    pdf.text(
                        `${index + 1}. ${seeker.fullname || "Unknown"} - ${seeker.email || "-"}`,
                        14,
                        y
                    );
                    y += 7;
                });
            }

            pdf.save(`skillbridge-admin-report-${new Date().toISOString().slice(0, 10)}.pdf`);
            toast.success("Admin report downloaded");
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not generate the admin report");
        } finally {
            setGeneratingReport(false);
        }
    };

    const generateAIBrief = async () => {
        try {
            setAiLoading(true);
            setAiError("");
            const response = await axios.post(
                `${backendLink}/api/v1/ai/admin/site-summary`,
                {},
                { withCredentials: true }
            );
            setAiBrief(response.data.insight);
            window.dispatchEvent(new Event("aiUsageChanged"));
        } catch (error) {
            setAiError(error.response?.data?.message || "Could not generate the AI site brief.");
        } finally {
            setAiLoading(false);
        }
    };

    return (
        <div className="p-3">
            <div className="mb-4">
                <h3 className="fw-bold mb-1">Dashboard</h3>
                <p className="text-muted mb-0">
                    Welcome back, Admin. Here's an overview of SkillBridge.
                </p>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <div className="p-3 border rounded-3">
                        <p className="text-muted mb-2">Total Jobs</p>
                        {
                            datas ? (
                                <h3 className="fw-bold mb-0">{datas.jobData}</h3>
                            ) : (
                                <h3 className="fw-bold mb-0">--</h3>
                            )
                        }
                        <small className="text-muted">Posted opportunities</small>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="p-3 border rounded-3">
                        <p className="text-muted mb-2">Employers</p>
                        {
                            datas ? (
                                <h3 className="fw-bold mb-0">{datas.employerData}</h3>
                            ) : (
                                <h3 className="fw-bold mb-0">--</h3>
                            )
                        }
                        <small className="text-muted">Registered companies</small>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="p-3 border rounded-3">
                        <p className="text-muted mb-2">Job Seekers</p>
                        {
                            datas ? (
                                <h3 className="fw-bold mb-0">{datas.userData}</h3>
                            ) : (
                                <h3 className="fw-bold mb-0">--</h3>
                            )
                        }
                        <small className="text-muted">Registered candidates</small>
                    </div>
                </div>
            </div>

            <div className="border rounded-3 p-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div>
                    <h5 className="fw-semibold mb-2">Quick Overview</h5>
                    <p className="text-muted mb-0">
                        Manage posted jobs, review registered employers, monitor
                        job seekers, and keep your platform running smoothly.
                    </p>
                </div>
                <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={generateReport}
                    disabled={generatingReport}
                >
                    {generatingReport ? (
                        <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                            Generating PDF...
                        </>
                    ) : (
                        <>
                            <FaDownload className="me-2" />
                            Download PDF report
                        </>
                    )}
                </button>
            </div>

            <div className="border rounded-3 p-3 mt-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                    <div>
                        <h5 className="fw-semibold mb-1">
                            <FaRobot className="me-2 text-primary" />
                            AI Site Brief
                        </h5>
                        <p className="text-muted small mb-0">
                            Operational observations generated from current platform metrics.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="btn btn-outline-dark"
                        onClick={generateAIBrief}
                        disabled={aiLoading}
                    >
                        <FaRobot className="me-2" />
                        {aiLoading ? "Generating..." : "Generate brief"}
                    </button>
                </div>
                {aiError && (
                    <div className="alert alert-warning mb-0 py-2 small">{aiError}</div>
                )}
                {aiBrief && (
                    <p className="small text-muted mb-0" style={{ whiteSpace: "pre-line" }}>
                        {aiBrief}
                    </p>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;