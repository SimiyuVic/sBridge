import { Link } from "react-router-dom";
import { FaMapMarkerAlt, FaClock, FaBuilding, FaArrowRight, FaCalendarAlt } from "react-icons/fa";

const JobCards = ({ allJobs }) => {
    const getDeadlineLabel = (deadline) => {
        if (!deadline) return "No deadline";

        const deadlineDate = new Date(deadline);
        if (Number.isNaN(deadlineDate.getTime())) return "Deadline unavailable";

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfDeadline = new Date(
            deadlineDate.getFullYear(),
            deadlineDate.getMonth(),
            deadlineDate.getDate()
        );
        const daysLeft = Math.ceil((startOfDeadline - startOfToday) / (1000 * 60 * 60 * 24));

        if (daysLeft < 0) return "Expired";
        if (daysLeft === 0) return "Expires today";
        if (daysLeft === 1) return "Expires in 1 day";
        return `Expires in ${daysLeft} days`;
    };

    return (
        <div className="row g-3">
            {allJobs.map((job) => {
                const deadlineLabel = getDeadlineLabel(job.deadline);
                const isExpired = deadlineLabel === "Expired";

                return (
                    <div className="col-md-6 col-xl-4" key={job._id}>
                        <article className="card h-100 border-0 shadow-sm rounded-4">
                            <div className="card-body d-flex flex-column p-4">
                                <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                                    <span
                                        className="badge px-3 py-2"
                                        style={{
                                            backgroundColor: "#e7f1ff",
                                            color: "#0d6efd",
                                            fontSize: "0.8rem"
                                        }}
                                    >
                                        {job.employmentType || "Full time"}
                                    </span>
                                    <span className={`badge ${isExpired ? "bg-secondary" : "bg-warning"} bg-opacity-10 ${isExpired ? "text-secondary" : "text-warning"} px-2 py-2`}>
                                        <FaCalendarAlt className="me-1" />
                                        {deadlineLabel}
                                    </span>
                                </div>

                                <h3 className="h5 fw-bold text-dark mb-2">{job.jobTitle}</h3>

                                <div className="text-primary fw-semibold mb-2">
                                    <FaBuilding className="me-2" />
                                    {job.companyName || "Company"}
                                </div>

                                <div className="d-flex flex-wrap gap-3 text-muted small mb-3">
                                    <span>
                                        <FaMapMarkerAlt className="me-1" />
                                        {job.location || "Location not specified"}
                                    </span>
                                    {job.experience && (
                                        <span>
                                            <FaClock className="me-1" />
                                            {job.experience}
                                        </span>
                                    )}
                                </div>

                                {job.requiredSkills?.length > 0 && (
                                    <div className="d-flex flex-wrap gap-1 mb-3">
                                        {job.requiredSkills.slice(0, 5).map((skill) => (
                                            <span className="badge bg-light text-primary border" key={skill}>
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <p className="text-muted small flex-grow-1 mb-4">
                                    {job.jobDescription
                                        ? `${job.jobDescription.slice(0, 120)}${job.jobDescription.length > 120 ? "..." : ""}`
                                        : "A new opportunity is waiting for the right candidate."}
                                </p>

                                <Link
                                    className="btn btn-primary d-flex align-items-center justify-content-center gap-2 mt-auto"
                                    to={`/job-details/${job._id}`}
                                >
                                    View opportunity
                                    <FaArrowRight />
                                </Link>
                            </div>
                        </article>
                    </div>
                );
            })}
        </div>
    );
}

export default JobCards;
