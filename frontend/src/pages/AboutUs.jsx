import { Link } from "react-router-dom";
import {
    FaArrowRight,
    FaBriefcase,
    FaBullseye,
    FaHandshake,
    FaRobot,
    FaShieldAlt,
    FaUsers
} from "react-icons/fa";

const About = () => {
    const values = [
        {
            icon: <FaHandshake />,
            title: "Fair connections",
            text: "We make opportunities easier to discover and help employers and candidates communicate clearly."
        },
        {
            icon: <FaRobot />,
            title: "Practical AI",
            text: "AI provides guidance and context; people remain responsible for every hiring decision."
        },
        {
            icon: <FaShieldAlt />,
            title: "Privacy-minded",
            text: "Profile, CV, account, and payment information is handled with role-based access controls."
        },
        {
            icon: <FaUsers />,
            title: "Built for growth",
            text: "SkillBridge supports job seekers, growing employers, and administrators in one workspace."
        }
    ];

    return (
        <main className="bg-light">
            <section
                className="text-white"
                style={{
                    background: "#315f84"
                }}
            >
                <div className="container py-5 py-lg-6">
                    <div className="row align-items-center g-5">
                        <div className="col-lg-7">
                            <h1 className="display-5 fw-bold mb-3">
                                Where skills meet opportunity.
                            </h1>
                            <p className="lead text-white-50 mb-4" style={{ maxWidth: 680 }}>
                                SkillBridge helps people find relevant work and helps employers discover candidates through a clear, secure, and modern recruitment experience.
                            </p>
                            <div className="d-flex flex-wrap gap-2">
                                <Link to="/all-jobs" className="btn btn-light px-4">
                                    Explore jobs
                                    <FaArrowRight className="ms-2" />
                                </Link>
                                <Link to="/signup" className="btn btn-outline-light px-4">
                                    Create an account
                                </Link>
                            </div>
                        </div>
                        <div className="col-lg-5">
                            <div className="card border-0 rounded-4 shadow-lg p-4 p-md-5 text-dark">
                                <div className="d-flex align-items-center gap-3 mb-4">
                                    <div
                                        className="rounded-4 d-flex align-items-center justify-content-center"
                                        style={{ width: 56, height: 56, background: "#edf4ff", color: "#3368A0" }}
                                    >
                                        <FaBullseye size={24} />
                                    </div>
                                    <div>
                                        <small className="text-muted d-block">Our mission</small>
                                        <strong>Make hiring more informed</strong>
                                    </div>
                                </div>
                                <p className="text-muted mb-0 lh-lg">
                                    Bring job requirements, candidate skills, applications, and communication into one focused platform that reduces guesswork.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="container py-5 py-lg-5">
                <div className="row g-4">
                    <div className="col-lg-4">
                        <h2 className="fw-bold mb-3">Designed around real recruitment needs</h2>
                        <p className="text-muted lh-lg">
                            SkillBridge is built to support each side of recruitment without forcing users into disconnected tools or lengthy manual processes.
                        </p>
                    </div>
                    <div className="col-lg-8">
                        <div className="row g-3">
                            {values.map((value) => (
                                <div className="col-md-6" key={value.title}>
                                    <div className="card border-0 shadow-sm rounded-4 h-100">
                                        <div className="card-body p-4">
                                            <div
                                                className="rounded-3 d-flex align-items-center justify-content-center mb-3"
                                                style={{ width: 44, height: 44, background: "#edf4ff", color: "#3368A0" }}
                                            >
                                                {value.icon}
                                            </div>
                                            <h5 className="fw-bold">{value.title}</h5>
                                            <p className="text-muted small mb-0 lh-lg">{value.text}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            <section className="container pb-5">
                <div className="card border-0 rounded-4 overflow-hidden shadow-sm">
                    <div className="row g-0">
                        <div className="col-md-6 p-4 p-md-5">
                            <div className="d-flex align-items-center gap-2 text-primary mb-3">
                                <FaBriefcase />
                                <span className="fw-bold">For employers</span>
                            </div>
                            <h3 className="fw-bold mb-3">Review candidates with more context</h3>
                            <p className="text-muted lh-lg mb-0">
                                Post structured opportunities, collect CVs and cover letters, filter applications, and use evidence-based AI guidance alongside human judgment.
                            </p>
                        </div>
                        <div className="col-md-6 p-4 p-md-5" style={{ background: "#edf4ff" }}>
                            <div className="d-flex align-items-center gap-2 text-primary mb-3">
                                <FaUsers />
                                <span className="fw-bold">For job seekers</span>
                            </div>
                            <h3 className="fw-bold mb-3">Understand where you fit</h3>
                            <p className="text-muted lh-lg mb-0">
                                Showcase skills and projects, receive pre-application fit insights, prepare stronger submissions, and follow application progress in one place.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
};

export default About;
