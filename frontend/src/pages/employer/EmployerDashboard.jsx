import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import toast from "react-hot-toast";
import { FaDownload } from "react-icons/fa";
import { jsPDF } from "jspdf";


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
                <div className="col-md-4">
                    <div className="border rounded-3 p-3">
                        <p className="text-muted mb-2">Posted Jobs</p>
                        {
                            allData ? (
                                <h3 className="fw-bold mb-0">
                                    {allData.jobData}
                                </h3>
                            ) : (
                                <h3 className="fw-bold mb-0">
                                    --
                                </h3>
                            )
                        }
                        <small className="text-muted">Your job listings</small>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="border rounded-3 p-3">
                        <p className="text-muted mb-2">Applicants</p>
                        <h3 className="fw-bold mb-0">
                            {allData ? allData.applicantCount : "--"}
                        </h3>
                        <small className="text-muted">Received applications</small>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="border rounded-3 p-3">
                        <p className="text-muted mb-2">Active Jobs</p>
                        {
                            allData ? (
                                <h3 className="fw-bold mb-0">
                                    {allData.activeJobs}
                                </h3>
                            ) : (
                                <h3 className="fw-bold mb-0">
                                    --
                                </h3>
                            )
                        }
                        <small className="text-muted">Currently available listings</small>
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
