import { Link } from "react-router-dom";
import { FaBriefcase, FaEnvelope, FaShieldAlt } from "react-icons/fa";

const Footer = () => {
    return (
        <footer className="mt-5 text-light" style={{ background: "#102b4e" }}>
            <div className="container py-5">
                <div className="row g-4">
                    <div className="col-lg-5">
                        <h4 className="fw-bold mb-3">
                            skill<span style={{ color: "#8dbce0" }}>Bridge</span>
                        </h4>
                        <p className="text-white-50 mb-4" style={{ maxWidth: 440 }}>
                            A modern recruitment platform for discovering opportunities, presenting skills, and managing the application process.
                        </p>
                        <Link to="/all-jobs" className="btn btn-light btn-sm">
                            <FaBriefcase className="me-2" />
                            Browse opportunities
                        </Link>
                    </div>

                    <div className="col-6 col-lg-2">
                        <h6 className="fw-bold mb-3">Explore</h6>
                        <ul className="list-unstyled small">
                            <li className="mb-2"><Link className="text-white-50 text-decoration-none" to="/all-jobs">Find jobs</Link></li>
                            <li className="mb-2"><Link className="text-white-50 text-decoration-none" to="/about-us">About us</Link></li>
                            <li><Link className="text-white-50 text-decoration-none" to="/contact-us">Contact</Link></li>
                        </ul>
                    </div>

                    <div className="col-6 col-lg-2">
                        <h6 className="fw-bold mb-3">Accounts</h6>
                        <ul className="list-unstyled small">
                            <li className="mb-2"><Link className="text-white-50 text-decoration-none" to="/login">Login</Link></li>
                            <li className="mb-2"><Link className="text-white-50 text-decoration-none" to="/job-seekers">Join as job seeker</Link></li>
                            <li><Link className="text-white-50 text-decoration-none" to="/employers">Join as employer</Link></li>
                        </ul>
                    </div>

                    <div className="col-lg-3">
                        <h6 className="fw-bold mb-3">Legal & support</h6>
                        <ul className="list-unstyled small">
                            <li className="mb-2">
                                <Link className="text-white-50 text-decoration-none" to="/privacy">
                                    <FaShieldAlt className="me-2" />
                                    Privacy notice
                                </Link>
                            </li>
                            <li className="mb-2">
                                <Link className="text-white-50 text-decoration-none" to="/terms">
                                    Terms of use
                                </Link>
                            </li>
                            <li>
                                <Link className="text-white-50 text-decoration-none" to="/contact-us">
                                    <FaEnvelope className="me-2" />
                                    Support
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>

                <hr className="border-light border-opacity-25 my-4" />
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
                    <p className="text-white-50 small mb-0">
                        © {new Date().getFullYear()} SkillBridge. All rights reserved.
                    </p>
                    <div className="d-flex gap-3 small">
                        <Link className="text-white-50 text-decoration-none" to="/privacy">Privacy</Link>
                        <Link className="text-white-50 text-decoration-none" to="/terms">Terms</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
