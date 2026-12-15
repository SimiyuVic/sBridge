import { Link } from "react-router-dom";
import { FaFileContract } from "react-icons/fa";

const Terms = () => (
    <main className="bg-light min-vh-100 py-5">
        <div className="container">
            <div className="mx-auto" style={{ maxWidth: 900 }}>
                <div className="card border-0 shadow-sm rounded-4">
                    <div className="card-body p-4 p-md-5">
                        <div className="d-flex align-items-center gap-3 mb-4">
                            <div
                                className="rounded-4 d-flex align-items-center justify-content-center"
                                style={{ width: 52, height: 52, background: "#edf4ff", color: "#3368A0" }}
                            >
                                <FaFileContract />
                            </div>
                            <div>
                                <span className="text-primary small fw-bold">Legal</span>
                                <h1 className="h3 fw-bold mb-0">Terms of Use</h1>
                            </div>
                        </div>

                        <p className="text-muted">
                            By using SkillBridge, you agree to use the platform lawfully and respect other users, employers, job seekers, and administrators.
                        </p>

                        <h2 className="h5 fw-bold mt-4">Accounts</h2>
                        <p className="text-muted">
                            You are responsible for account credentials and for information submitted through your account. Do not impersonate another person or organization.
                        </p>

                        <h2 className="h5 fw-bold mt-4">Job and application conduct</h2>
                        <p className="text-muted">
                            Employers must provide accurate role information and handle applicant information responsibly. Job seekers must submit truthful professional information and authorized CVs.
                        </p>

                        <h2 className="h5 fw-bold mt-4">AI guidance</h2>
                        <p className="text-muted">
                            AI qualification, coaching, and applicant insights are recommendations only. Employers remain responsible for human review and employment decisions.
                        </p>

                        <h2 className="h5 fw-bold mt-4">Payments</h2>
                        <p className="text-muted">
                            Job publication and AI subscription charges are processed through M-Pesa. A payment is active only after a successful and reconciled transaction.
                        </p>

                        <h2 className="h5 fw-bold mt-4">Prohibited use</h2>
                        <p className="text-muted mb-4">
                            Abuse, unauthorized access, scraping, malware, deceptive listings, payment fraud, harassment, and attempts to bypass platform protections are prohibited.
                        </p>

                        <Link to="/contact-us" className="btn btn-primary">
                            Contact SkillBridge
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    </main>
);

export default Terms;
