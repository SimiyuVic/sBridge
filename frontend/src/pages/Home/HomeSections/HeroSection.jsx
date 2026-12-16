import { Link } from "react-router-dom";
import { FaArrowRight, FaBriefcase, FaUserTie } from "react-icons/fa";

import { useSelector } from "react-redux";

const HeroSection = () => {

    const status = useSelector((state) => state.auth.isLoggedIn);

    return (
        <section className="bg-white border-bottom">
            <div className="container py-5 py-lg-6">
                <div className="row align-items-center g-5">
                    <div className="col-lg-6">
                        <h1 className="display-5 fw-bold mb-3" style={{ color: "#102b4e" }}>
                            Find the right role. Hire the right person.
                        </h1>
                        <p className="lead text-muted mb-4">
                            SkillBridge brings job opportunities, candidate skills, applications, and AI-assisted review into one practical platform.
                        </p>
                        <div className="d-flex flex-wrap gap-2">
                            <Link to="/all-jobs" className="btn btn-primary px-4 py-2">
                                <FaBriefcase className="me-2" />
                                Find jobs
                            </Link>
                            {
                                status ? (
                                    <span className="text-success fw-semibold">
                                        
                                    </span>
                                ) : (
                                    <Link to="/employers" className="btn btn-outline-primary px-4 py-2">
                                        <FaUserTie className="me-2" />
                                        Hire talent
                                    </Link>
                                )
                            }
                        </div>
                        <div className="d-flex flex-wrap gap-4 mt-4 small text-muted">
                            <span>Structured applications</span>
                            <span>CV and cover letters</span>
                            <span>AI qualification guidance</span>
                        </div>
                    </div>

                    <div className="col-lg-6">
                        <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                            <img
                                src="/images/HeroSection.jpg"
                                alt="Professionals reviewing job opportunities"
                                className="w-100"
                                style={{ height: 390, objectFit: "cover" }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default HeroSection;
