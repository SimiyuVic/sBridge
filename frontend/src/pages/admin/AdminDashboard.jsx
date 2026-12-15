import axios from "axios";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { FaDownload, FaRobot } from "react-icons/fa";
import { jsPDF } from "jspdf";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";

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
            pdf.text(`Applications: ${summary.applicationData ?? 0}`, 14, y);
            y += 6;
            pdf.text(`Published jobs: ${summary.publishedJobData ?? 0}`, 14, y);
            y += 12;
            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(12);
            pdf.text("Payment Summary", 14, y);
            y += 8;
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(10);
            pdf.text(`Successful payments: ${summary.payments?.successfulCount ?? 0}`, 14, y);
            y += 6;
            pdf.text(`Successful amount: KES ${summary.payments?.successfulAmount ?? 0}`, 14, y);
            y += 6;
            pdf.text(`Job publishing payments: ${summary.payments?.jobPostingCount ?? 0}`, 14, y);
            y += 6;
            pdf.text(`AI subscription payments: ${summary.payments?.aiSubscriptionCount ?? 0}`, 14, y);
            y += 6;
            pdf.text(`Failed payments: ${summary.payments?.failedCount ?? 0}`, 14, y);
            y += 6;
            pdf.text(`Pending payments: ${summary.payments?.pendingCount ?? 0}`, 14, y);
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
                {[
                    ["Applications", datas?.applicationData, "#4f46e5", "Submitted"],
                    ["Published jobs", datas?.publishedJobData, "#10b981", "Live listings"],
                    ["Employers", datas?.employerData, "#f59e0b", "Registered"],
                    ["Job seekers", datas?.userData, "#0ea5e9", "Registered"]
                ].map(([label, value, color, helper]) => (
                    <div className="col-sm-6 col-xl-3" key={label}>
                        <div className="card border-0 shadow-sm rounded-4 h-100">
                            <div className="card-body p-3">
                                <div className="d-flex align-items-center justify-content-between">
                                    <div>
                                        <p className="text-muted small mb-1">{label}</p>
                                        <h3 className="fw-bold mb-0">{value ?? "--"}</h3>
                                    </div>
                                    <span
                                        className="rounded-circle"
                                        style={{ width: 12, height: 12, background: color, boxShadow: `0 0 0 7px ${color}18` }}
                                    />
                                </div>
                                <small className="text-muted">{helper}</small>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="row g-3 mb-4">
                <div className="col-lg-8">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4">
                            <div className="d-flex justify-content-between align-items-start mb-3">
                                <div>
                                    <h5 className="fw-bold mb-1">7-day platform activity</h5>
                                    <p className="text-muted small mb-0">Applications and jobs created</p>
                                </div>
                            </div>
                            <div style={{ width: "100%", height: 280 }}>
                                <ResponsiveContainer>
                                    <AreaChart data={datas?.trend || []}>
                                        <defs>
                                            <linearGradient id="applicationFill" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35}/>
                                                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                                            </linearGradient>
                                            <linearGradient id="jobFill" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="day" tickLine={false} axisLine={false} />
                                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                                        <Tooltip />
                                        <Area type="monotone" dataKey="applications" stroke="#4f46e5" fill="url(#applicationFill)" strokeWidth={3} />
                                        <Area type="monotone" dataKey="jobs" stroke="#10b981" fill="url(#jobFill)" strokeWidth={3} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-lg-4">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-1">Revenue split</h5>
                            <p className="text-muted small mb-3">Successful payments</p>
                            <div style={{ width: "100%", height: 210 }}>
                                <ResponsiveContainer>
                                    <PieChart>
                                        <Pie
                                            data={[
                                                { name: "Job publishing", value: datas?.payments?.jobPostingAmount || 0 },
                                                { name: "AI subscriptions", value: datas?.payments?.aiSubscriptionAmount || 0 }
                                            ]}
                                            dataKey="value"
                                            nameKey="name"
                                            innerRadius={58}
                                            outerRadius={82}
                                            paddingAngle={4}
                                        >
                                            <Cell fill="#4f46e5" />
                                            <Cell fill="#10b981" />
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="d-flex justify-content-between small">
                                <span className="text-muted">Successful</span>
                                <strong>{datas?.payments?.successfulCount || 0}</strong>
                            </div>
                            <div className="d-flex justify-content-between small mt-2">
                                <span className="text-muted">Failed / pending</span>
                                <strong>{(datas?.payments?.failedCount || 0)} / {(datas?.payments?.pendingCount || 0)}</strong>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-lg-7">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-1">Revenue performance</h5>
                            <p className="text-muted small mb-3">Last 7 days</p>
                            <div style={{ width: "100%", height: 230 }}>
                                <ResponsiveContainer>
                                    <BarChart data={datas?.trend || []}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="day" tickLine={false} axisLine={false} />
                                        <YAxis tickLine={false} axisLine={false} />
                                        <Tooltip />
                                        <Bar dataKey="revenue" fill="#4f46e5" radius={[8, 8, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-lg-5">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-3">Payment health</h5>
                            {[
                                ["Successful", datas?.payments?.successfulCount || 0, "#10b981"],
                                ["Pending", datas?.payments?.pendingCount || 0, "#f59e0b"],
                                ["Failed", datas?.payments?.failedCount || 0, "#ef4444"]
                            ].map(([label, value, color]) => (
                                <div className="d-flex align-items-center justify-content-between py-2 border-bottom" key={label}>
                                    <span className="d-flex align-items-center gap-2 small">
                                        <span className="rounded-circle" style={{ width: 8, height: 8, background: color }} />
                                        {label}
                                    </span>
                                    <strong>{value}</strong>
                                </div>
                            ))}
                            <div className="mt-3 p-3 rounded-3 bg-light">
                                <small className="text-muted d-block">Total successful revenue</small>
                                <h4 className="fw-bold mb-0">
                                    KES {Number(datas?.payments?.successfulAmount || 0).toLocaleString()}
                                </h4>
                            </div>
                        </div>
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