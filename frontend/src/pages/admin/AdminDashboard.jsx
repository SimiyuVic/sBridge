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

/* ---------------------------------------------------------------
   AI Site Brief (redesigned)
---------------------------------------------------------------- */

const TONES = {
    critical: {
        label: "Critical",
        color: "#dc2626",
        soft: "#fef2f2",
        icon: "bi-exclamation-octagon-fill",
        rank: 0
    },
    warning: {
        label: "Attention",
        color: "#d97706",
        soft: "#fffbeb",
        icon: "bi-exclamation-circle-fill",
        rank: 1
    },
    good: {
        label: "Healthy",
        color: "#16a34a",
        soft: "#f0fdf4",
        icon: "bi-check-circle-fill",
        rank: 2
    }
};

const getTone = (t) => TONES[t] || TONES.warning;

const aiBriefStyles = `
.aipi-card { border: 1px solid #e5e7eb; }
.aipi-tile { transition: transform .15s ease, box-shadow .15s ease; }
.aipi-tile:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(15,23,42,.08); }
.aipi-action { transition: background-color .15s ease, border-color .15s ease; }
.aipi-action:hover { background-color: #f8fafc; border-color: #cbd5e1 !important; }
.aipi-line::before {
    content: "";
    position: absolute;
    left: 15px;
    top: 34px;
    bottom: -14px;
    width: 2px;
    background: #e2e8f0;
}
.aipi-line:last-child::before { display: none; }
.aipi-skel {
    background: linear-gradient(90deg, #eef1f5 25%, #f8fafc 37%, #eef1f5 63%);
    background-size: 400% 100%;
    animation: aipi-shimmer 1.4s ease infinite;
    border-radius: 12px;
}
@keyframes aipi-shimmer { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }
`;

const AIBriefSkeleton = () => (
    <div className="mt-4">
        <div className="aipi-skel mb-4" style={{ height: 130 }} />
        <div className="row g-3 mb-4">
            {[...Array(5)].map((_, i) => (
                <div className="col-6 col-md-4 col-xl" key={i}>
                    <div className="aipi-skel" style={{ height: 110 }} />
                </div>
            ))}
        </div>
        <div className="row g-4">
            <div className="col-lg-5"><div className="aipi-skel" style={{ height: 200 }} /></div>
            <div className="col-lg-7"><div className="aipi-skel" style={{ height: 200 }} /></div>
        </div>
    </div>
);

const AIBriefCard = ({ aiBrief, aiLoading, aiError, onGenerate }) => {
    const health = Array.isArray(aiBrief?.health)
        ? [...aiBrief.health].sort((a, b) => getTone(a.tone).rank - getTone(b.tone).rank)
        : [];

    const counts = health.reduce(
        (acc, h) => {
            const key = TONES[h.tone] ? h.tone : "warning";
            acc[key] += 1;
            return acc;
        },
        { critical: 0, warning: 0, good: 0 }
    );

    const overall = counts.critical > 0 ? "critical" : counts.warning > 0 ? "warning" : "good";
    const overallTone = TONES[overall];

    return (
        <div className="card aipi-card shadow-sm rounded-4 mt-4 overflow-hidden">
            <style>{aiBriefStyles}</style>

            <div className="card-body p-3 p-md-4">
                {/* Header */}
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <div
                            className="d-flex align-items-center justify-content-center rounded-3"
                            style={{
                                width: 48,
                                height: 48,
                                background: "linear-gradient(135deg,#1749e8,#6d5dfc)",
                                color: "#fff"
                            }}
                        >
                            <FaRobot size={22} />
                        </div>
                        <div>
                            <h5 className="fw-bold mb-0">AI Site Brief</h5>
                            <p className="text-muted small mb-0">
                                Operational observations generated from current platform metrics.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="btn btn-dark rounded-pill px-4"
                        onClick={onGenerate}
                        disabled={aiLoading}
                    >
                        {aiLoading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" />
                                Analyzing...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-stars me-2"></i>
                                {aiBrief ? "Refresh insights" : "Generate insights"}
                            </>
                        )}
                    </button>
                </div>

                {/* Error */}
                {aiError && (
                    <div className="alert alert-warning d-flex align-items-center mt-4 mb-0 small rounded-3">
                        <i className="bi bi-exclamation-triangle-fill me-2"></i>
                        {aiError}
                    </div>
                )}

                {/* Empty state */}
                {!aiBrief && !aiLoading && !aiError && (
                    <div
                        className="text-center py-5 mt-3 rounded-4"
                        style={{ background: "#f8fafc", border: "1px dashed #cbd5e1" }}
                    >
                        <div
                            className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
                            style={{ width: 64, height: 64, background: "#eaf1f8", color: "#1749e8" }}
                        >
                            <FaRobot size={28} />
                        </div>
                        <h6 className="fw-semibold">Get an AI-powered platform assessment</h6>
                        <p className="text-muted small mb-0 mx-auto" style={{ maxWidth: 420 }}>
                            Spot operational issues, understand performance and see
                            prioritized next steps in one glance.
                        </p>
                    </div>
                )}

                {/* Loading */}
                {aiLoading && <AIBriefSkeleton />}

                {/* Result */}
                {aiBrief && !aiLoading && (
                    typeof aiBrief === "object" ? (
                        <div className="mt-4">
                            {/* Hero */}
                            <div
                                className="rounded-4 p-4 mb-4 position-relative overflow-hidden"
                                style={{
                                    background: "linear-gradient(135deg,#0f172a 0%,#1e3a8a 100%)",
                                    color: "#fff"
                                }}
                            >
                                <div
                                    style={{
                                        position: "absolute",
                                        right: -60,
                                        top: -60,
                                        width: 200,
                                        height: 200,
                                        borderRadius: "50%",
                                        background: "rgba(255,255,255,.06)"
                                    }}
                                />
                                <div className="d-flex align-items-center flex-wrap gap-2 mb-3 position-relative">
                                    <span
                                        className="badge rounded-pill px-3 py-2"
                                        style={{ background: "rgba(255,255,255,.15)", letterSpacing: ".06em" }}
                                    >
                                        <i className="bi bi-stars me-1"></i> AI ASSESSMENT
                                    </span>
                                    <span
                                        className="badge rounded-pill px-3 py-2"
                                        style={{ background: overallTone.color }}
                                    >
                                        <i className={`bi ${overallTone.icon} me-1`}></i>
                                        {overall === "critical"
                                            ? "Action needed"
                                            : overall === "warning"
                                                ? "Needs attention"
                                                : "All healthy"}
                                    </span>
                                </div>

                                <h4 className="fw-bold mb-2 position-relative">
                                    {aiBrief.headline || "Platform overview"}
                                </h4>

                                {aiBrief.summary ? (
                                    <p className="mb-0 position-relative" style={{ opacity: 0.8 }}>
                                        {aiBrief.summary}
                                    </p>
                                ) : (
                                    health.length > 0 && (
                                        <div
                                            className="d-flex flex-wrap gap-3 small position-relative"
                                            style={{ opacity: 0.9 }}
                                        >
                                            <span>
                                                <i className="bi bi-circle-fill me-1" style={{ color: "#f87171", fontSize: 9 }}></i>
                                                {counts.critical} critical
                                            </span>
                                            <span>
                                                <i className="bi bi-circle-fill me-1" style={{ color: "#fbbf24", fontSize: 9 }}></i>
                                                {counts.warning} attention
                                            </span>
                                            <span>
                                                <i className="bi bi-circle-fill me-1" style={{ color: "#4ade80", fontSize: 9 }}></i>
                                                {counts.good} healthy
                                            </span>
                                        </div>
                                    )
                                )}
                            </div>

                            {/* Health tiles */}
                            {health.length > 0 && (
                                <div className="mb-4">
                                    <h6 className="fw-bold mb-3">Platform health</h6>
                                    <div className="row g-3">
                                        {health.map((item, index) => {
                                            const t = getTone(item.tone);
                                            return (
                                                <div className="col-6 col-md-4 col-xl" key={`${item.label}-${index}`}>
                                                    <div
                                                        className="aipi-tile bg-white rounded-4 p-3 h-100 position-relative overflow-hidden"
                                                        style={{ border: "1px solid #e5e7eb" }}
                                                    >
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                top: 0,
                                                                left: 0,
                                                                right: 0,
                                                                height: 4,
                                                                background: t.color
                                                            }}
                                                        />
                                                        <small className="text-muted d-block mt-1">{item.label}</small>
                                                        <div
                                                            className="fw-bold my-1"
                                                            style={{ fontSize: "2rem", lineHeight: 1.1 }}
                                                        >
                                                            {item.value}
                                                        </div>
                                                        <span
                                                            className="badge rounded-pill fw-semibold"
                                                            style={{ background: t.soft, color: t.color }}
                                                        >
                                                            <i className={`bi ${t.icon} me-1`}></i>
                                                            {t.label}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Concerns + Actions */}
                            <div className="row g-4">
                                {aiBrief.concerns?.length > 0 && (
                                    <div className="col-lg-5">
                                        <div
                                            className="rounded-4 p-3 p-md-4 h-100"
                                            style={{ background: "#fffbeb", border: "1px solid #fde68a" }}
                                        >
                                            <h6 className="fw-bold mb-3" style={{ color: "#92400e" }}>
                                                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                                                Areas requiring attention
                                            </h6>
                                            <ul className="list-unstyled mb-0 d-flex flex-column gap-3">
                                                {aiBrief.concerns.map((item, index) => (
                                                    <li key={`${item}-${index}`} className="d-flex align-items-start gap-2">
                                                        <i
                                                            className="bi bi-dot flex-shrink-0"
                                                            style={{ color: "#d97706", fontSize: "1.6rem", lineHeight: 1, marginTop: -2 }}
                                                        ></i>
                                                        <span className="small" style={{ color: "#451a03" }}>
                                                            {item}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}

                                {aiBrief.actions?.length > 0 && (
                                    <div className={aiBrief.concerns?.length > 0 ? "col-lg-7" : "col-12"}>
                                        <h6 className="fw-bold mb-3">
                                            <i className="bi bi-lightbulb-fill text-primary me-2"></i>
                                            Recommended actions
                                        </h6>
                                        <div className="d-flex flex-column gap-3">
                                            {aiBrief.actions.map((item, index) => (
                                                <div
                                                    key={`${item}-${index}`}
                                                    className="aipi-line position-relative d-flex align-items-start gap-3"
                                                >
                                                    <div
                                                        className="rounded-circle d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                                                        style={{
                                                            width: 32,
                                                            height: 32,
                                                            background: "#1749e8",
                                                            color: "#fff",
                                                            fontSize: 14,
                                                            zIndex: 1
                                                        }}
                                                    >
                                                        {index + 1}
                                                    </div>
                                                    <div
                                                        className="aipi-action flex-grow-1 rounded-3 p-3 bg-white"
                                                        style={{ border: "1px solid #e5e7eb" }}
                                                    >
                                                        <p className="small mb-0">{item}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="border-top mt-4 pt-3 d-flex align-items-center gap-2">
                                <i className="bi bi-info-circle text-muted"></i>
                                <small className="text-muted">
                                    AI-generated from available platform metrics. Verify critical
                                    observations before taking action.
                                </small>
                            </div>
                        </div>
                    ) : (
                        <div
                            className="mt-4 rounded-4 p-3"
                            style={{ background: "#f8fafc", border: "1px solid #e5e7eb" }}
                        >
                            <p className="small text-muted mb-0" style={{ whiteSpace: "pre-line" }}>
                                {aiBrief}
                            </p>
                        </div>
                    )
                )}
            </div>
        </div>
    );
};

/* ---------------------------------------------------------------
   Admin Dashboard
---------------------------------------------------------------- */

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
                toast.error(error?.response?.data?.message || "Cannot fetch details");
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

            {datas?.alerts?.length > 0 && (
                <div className="card border-0 shadow-sm rounded-4 mb-4">
                    <div className="card-body p-4">
                        <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
                            <div>
                                <h5 className="fw-bold mb-1">Attention required</h5>
                                <p className="text-muted small mb-0">Unusual events detected by platform monitoring</p>
                            </div>
                            <span className="badge bg-danger bg-opacity-10 text-danger px-3 py-2">
                                {datas.alerts.length} alert{datas.alerts.length === 1 ? "" : "s"}
                            </span>
                        </div>
                        <div className="row g-2">
                            {datas.alerts.map((alert, index) => (
                                <div className="col-md-6" key={`${alert.title}-${index}`}>
                                    <div className={`border rounded-3 p-3 h-100 ${alert.severity === "high" ? "border-danger" : ""}`}>
                                        <div className="d-flex justify-content-between gap-2">
                                            <strong className="small">{alert.title}</strong>
                                            <span className={`badge ${alert.severity === "high" ? "bg-danger" : "bg-warning text-dark"}`}>
                                                {alert.severity}
                                            </span>
                                        </div>
                                        <p className="text-muted small mb-0 mt-2">{alert.message}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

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
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="day" tickLine={false} axisLine={false} />
                                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                                        <Tooltip />
                                        <Area type="monotone" dataKey="applications" stroke="#4f46e5" fill="#e8e7ff" strokeWidth={3} />
                                        <Area type="monotone" dataKey="jobs" stroke="#10b981" fill="#dcf4e9" strokeWidth={3} />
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

            <AIBriefCard
                aiBrief={aiBrief}
                aiLoading={aiLoading}
                aiError={aiError}
                onGenerate={generateAIBrief}
            />
        </div>
    );
};

export default AdminDashboard;