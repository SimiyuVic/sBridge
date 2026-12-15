import { FaBriefcase, FaFileAlt, FaRobot, FaSearch } from "react-icons/fa";

const HowItWorksSection = () => {
    const steps = [
        {
            icon: <FaSearch />,
            number: "01",
            title: "Find a relevant role",
            text: "Browse published jobs and filter by title, location, employment type, or required skills."
        },
        {
            icon: <FaFileAlt />,
            number: "02",
            title: "Prepare stronger evidence",
            text: "Add skills and projects, upload a PDF CV, and explain your experience in a cover letter."
        },
        {
            icon: <FaRobot />,
            number: "03",
            title: "Understand the match",
            text: "AI compares explicit skills and job requirements, highlights matches and gaps, and gives practical guidance."
        },
        {
            icon: <FaBriefcase />,
            number: "04",
            title: "Continue with humans",
            text: "Employers review profiles and applications, while people make the final hiring decisions."
        }
    ];

    return (
        <section className="bg-white py-5">
            <div className="container">
                <div className="text-center mx-auto mb-4" style={{ maxWidth: 720 }}>
                    <h2 className="fw-bold mb-2">A clearer path from job discovery to review</h2>
                    <p className="text-muted mb-0">
                        SkillBridge is a recruitment workspace for job seekers, employers, and administrators.
                    </p>
                </div>
                <div className="row g-3">
                    {steps.map((step) => (
                        <div className="col-md-6 col-xl-3" key={step.number}>
                            <div className="card border-0 shadow-sm rounded-4 h-100">
                                <div className="card-body p-4">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <div
                                            className="rounded-3 d-flex align-items-center justify-content-center"
                                            style={{ width: 44, height: 44, background: "#edf4f8", color: "#315f84" }}
                                        >
                                            {step.icon}
                                        </div>
                                        <span className="small fw-bold text-muted">{step.number}</span>
                                    </div>
                                    <h5 className="fw-bold">{step.title}</h5>
                                    <p className="text-muted small mb-0 lh-lg">{step.text}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default HowItWorksSection;
