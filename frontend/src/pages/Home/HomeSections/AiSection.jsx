import { FaBriefcase, FaBrain, FaCheckCircle, FaShieldAlt, FaUserCheck } from "react-icons/fa";
import { Link } from "react-router-dom";

const AiSection = () => {
    const points = [
        {
            icon: <FaCheckCircle />,
            title: "Compare evidence",
            text: "AI considers the job title, required skills, experience, profile, projects, CV, and cover letter."
        },
        {
            icon: <FaBrain />,
            title: "Explain the match",
            text: "Applicants and employers receive matched requirements, gaps, fit scores, and practical next steps."
        },
        {
            icon: <FaUserCheck />,
            title: "Keep people in control",
            text: "AI provides guidance only. Employers make every hiring decision and applicants remain in control of their profile."
        }
    ];

    return (
        <section className="py-5" style={{ background: "#edf4f8" }}>
            <div className="container py-lg-3">
                <div className="row g-5 align-items-center">
                    <div className="col-lg-5">
                        <h2 className="fw-bold mb-3">Better context for every application</h2>
                        <p className="text-muted lh-lg mb-4">
                            SkillBridge uses AI to reduce guesswork. It helps applicants understand where they may fit and helps employers prepare a more evidence-based review.
                        </p>
                        <Link to="/all-jobs" className="btn btn-primary">
                            Explore opportunities
                        </Link>
                    </div>
                    <div className="col-lg-7">
                        <div className="row g-3">
                            {points.map((point) => (
                                <div className="col-md-4" key={point.title}>
                                    <div className="card border-0 rounded-4 h-100 shadow-sm">
                                        <div className="card-body p-4">
                                            <div
                                                className="rounded-3 d-flex align-items-center justify-content-center mb-3"
                                                style={{ width: 44, height: 44, background: "#dceaf2", color: "#315f84" }}
                                            >
                                                {point.icon}
                                            </div>
                                            <h5 className="fw-bold">{point.title}</h5>
                                            <p className="text-muted small mb-0 lh-lg">{point.text}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="d-flex flex-wrap gap-3 mt-3">
                            <span className="small text-muted">
                                <FaBriefcase className="text-primary me-2" />
                                For employers
                            </span>
                            <span className="small text-muted">
                                <FaShieldAlt className="text-primary me-2" />
                                Fair, explainable guidance
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default AiSection;
