import { Link } from "react-router-dom";
import { FaShieldAlt } from "react-icons/fa";

const Privacy = () => (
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
                                <FaShieldAlt />
                            </div>
                            <div>
                                <span className="text-primary small fw-bold">Legal</span>
                                <h1 className="h3 fw-bold mb-0">Privacy Notice</h1>
                            </div>
                        </div>

                        <p className="text-muted">
                            This notice explains how SkillBridge collects and uses account, recruitment, communication, CV, and payment information.
                        </p>

                        <h2 className="h5 fw-bold mt-4">Information we collect</h2>
                        <p className="text-muted">
                            We may collect registration details, profile information, skills, projects, applications, CV and cover-letter content, messages, transaction records, and security logs.
                        </p>

                        <h2 className="h5 fw-bold mt-4">How information is used</h2>
                        <p className="text-muted">
                            Information is used to operate accounts, publish and manage jobs, support applications and communication, process payments, generate AI-assisted guidance, prevent abuse, and maintain platform security.
                        </p>

                        <h2 className="h5 fw-bold mt-4">Access and sharing</h2>
                        <p className="text-muted">
                            Employers receive relevant applicant information for jobs they own. Administrators receive operational information needed to manage the platform. AI and payment providers receive only data required to perform those services.
                        </p>

                        <h2 className="h5 fw-bold mt-4">Account choices</h2>
                        <p className="text-muted">
                            Users may update profiles, remove supported profile data, change passwords, and request account or data assistance through the Contact page.
                        </p>

                        <h2 className="h5 fw-bold mt-4">Security</h2>
                        <p className="text-muted mb-4">
                            We use access controls, encryption in transit, secure session cookies, audit logging, and rate limits. No system can guarantee absolute security.
                        </p>

                        <Link to="/contact-us" className="btn btn-primary">
                            Contact us about privacy
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    </main>
);

export default Privacy;
