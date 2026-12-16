import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import toast from "react-hot-toast";
import { MdCode, MdSchool } from "react-icons/md";
import { FaExternalLinkAlt, FaTrash } from "react-icons/fa";

const Skills = () => {
    const backendLink = useSelector((state) => state.prod.link);
    const [profile, setProfile] = useState({ skills: [], projects: [] });
    const [loading, setLoading] = useState(true);
    const [skillName, setSkillName] = useState("");
    const [skillSubmitting, setSkillSubmitting] = useState(false);
    const [projectSubmitting, setProjectSubmitting] = useState(false);
    const [project, setProject] = useState({
        title: "",
        description: "",
        technologies: "",
        link: ""
    });
    const [brief, setBrief] = useState({
        topGaps: [],
        opportunities: [],
        profileStrength: { skillsAdded: 0, projectsAdded: 0 }
    });
    const [briefLoading, setBriefLoading] = useState(true);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const response = await axios.get(
                `${backendLink}/api/v1/jobseeker/profile`,
                { withCredentials: true }
            );
            setProfile(response.data.profile || { skills: [], projects: [] });
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not load your profile");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
        fetchOpportunityBrief();
    }, [backendLink]);

    const fetchOpportunityBrief = async () => {
        try {
            setBriefLoading(true);
            const response = await axios.get(
                `${backendLink}/api/v1/jobseeker/profile/opportunity-brief`,
                { withCredentials: true }
            );
            setBrief(response.data);
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not build your opportunity brief");
        } finally {
            setBriefLoading(false);
        }
    };

    const addSkill = async (event) => {
        event.preventDefault();
        if (!skillName.trim()) {
            toast.error("Enter a skill name");
            return;
        }

        try {
            setSkillSubmitting(true);
            const response = await axios.post(
                `${backendLink}/api/v1/jobseeker/profile/skills`,
                { name: skillName },
                { withCredentials: true }
            );
            setProfile((current) => ({
                ...current,
                skills: [...(current.skills || []), response.data.skill]
            }));
            setSkillName("");
            toast.success(response.data.message);
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not add the skill");
        } finally {
            setSkillSubmitting(false);
        }
    };

    const addProject = async (event) => {
        event.preventDefault();
        if (!project.title.trim()) {
            toast.error("Enter a project title");
            return;
        }

        try {
            setProjectSubmitting(true);
            const response = await axios.post(
                `${backendLink}/api/v1/jobseeker/profile/projects`,
                project,
                { withCredentials: true }
            );
            setProfile((current) => ({
                ...current,
                projects: [...(current.projects || []), response.data.project]
            }));
            setProject({ title: "", description: "", technologies: "", link: "" });
            toast.success(response.data.message);
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not add the project");
        } finally {
            setProjectSubmitting(false);
        }
    };

    const deleteSkill = async (skillId) => {
        try {
            await axios.delete(
                `${backendLink}/api/v1/jobseeker/profile/skills/${skillId}`,
                { withCredentials: true }
            );
            setProfile((current) => ({
                ...current,
                skills: (current.skills || []).filter((skill) => skill._id !== skillId)
            }));
            toast.success("Skill removed");
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not remove the skill");
        }
    };

    const deleteProject = async (projectId) => {
        try {
            await axios.delete(
                `${backendLink}/api/v1/jobseeker/profile/projects/${projectId}`,
                { withCredentials: true }
            );
            setProfile((current) => ({
                ...current,
                projects: (current.projects || []).filter((item) => item._id !== projectId)
            }));
            toast.success("Project removed");
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not remove the project");
        }
    };

    return (
        <div className="p-3 p-md-4">
            <div className="mb-4">
                <h3 className="fw-bold mb-1">My Skills &amp; Projects</h3>
                <p className="text-muted mb-0">
                    Showcase what you can do and the work you have completed.
                </p>
            </div>

            {loading ? (
                <div className="card border-0 shadow-sm rounded-4 p-4">
                    <div className="d-flex align-items-center gap-3">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading profile...</span>
                        </div>
                        <span className="fw-semibold">Loading your skills and projects...</span>
                    </div>
                </div>
            ) : (
                <div className="row g-4">
                    <div className="col-lg-5">
                        <div className="card border-0 shadow-sm rounded-4 mb-4">
                            <div className="card-body p-4">
                                <h5 className="fw-semibold mb-3">
                                    <MdSchool size={22} className="me-2 text-primary" />
                                    Add a skill
                                </h5>
                                <form onSubmit={addSkill}>
                                    <label htmlFor="skill-name" className="form-label">Skill name</label>
                                    <input
                                        id="skill-name"
                                        type="text"
                                        className="form-control mb-3"
                                        placeholder="e.g. React, PHP, UI Design"
                                        value={skillName}
                                        maxLength={100}
                                        onChange={(event) => setSkillName(event.target.value)}
                                    />
                                    <button type="submit" className="btn btn-primary" disabled={skillSubmitting}>
                                        {skillSubmitting ? "Adding..." : "Add skill"}
                                    </button>
                                </form>
                            </div>
                        </div>

                        <div className="card border-0 shadow-sm rounded-4">
                            <div className="card-body p-4">
                                <h5 className="fw-semibold mb-3">
                                    <MdCode size={22} className="me-2 text-primary" />
                                    Add a project
                                </h5>
                                <form onSubmit={addProject}>
                                    <div className="mb-3">
                                        <label htmlFor="project-title" className="form-label">Project title</label>
                                        <input
                                            id="project-title"
                                            type="text"
                                            className="form-control"
                                            placeholder="e.g. Job Application System"
                                            value={project.title}
                                            maxLength={150}
                                            onChange={(event) => setProject({ ...project, title: event.target.value })}
                                        />
                                    </div>
                                    <div className="mb-3">
                                        <label htmlFor="project-description" className="form-label">Description</label>
                                        <textarea
                                            id="project-description"
                                            className="form-control"
                                            rows="3"
                                            placeholder="Describe what you built..."
                                            value={project.description}
                                            maxLength={5000}
                                            onChange={(event) => setProject({ ...project, description: event.target.value })}
                                        />
                                    </div>
                                    <div className="mb-3">
                                        <label htmlFor="project-technologies" className="form-label">Technologies</label>
                                        <input
                                            id="project-technologies"
                                            type="text"
                                            className="form-control"
                                            placeholder="React, Node.js, MongoDB"
                                            value={project.technologies}
                                            onChange={(event) => setProject({ ...project, technologies: event.target.value })}
                                        />
                                    </div>
                                    <div className="mb-3">
                                        <label htmlFor="project-link" className="form-label">Project link</label>
                                        <input
                                            id="project-link"
                                            type="url"
                                            className="form-control"
                                            placeholder="https://github.com/username/project"
                                            value={project.link}
                                            onChange={(event) => setProject({ ...project, link: event.target.value })}
                                        />
                                    </div>
                                    <button type="submit" className="btn btn-primary" disabled={projectSubmitting}>
                                        {projectSubmitting ? "Adding..." : "Add project"}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>

                    <div className="col-lg-7">
                        <div className="card border-0 shadow-sm rounded-4 mb-4">
                            <div className="card-body p-4">
                                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                    <div>
                                        <h5 className="fw-semibold mb-1">Opportunity Brief</h5>
                                        <p className="text-muted small mb-0">
                                            A live skill-gap guide based on current published jobs.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn btn-outline-primary btn-sm"
                                        onClick={fetchOpportunityBrief}
                                        disabled={briefLoading}
                                    >
                                        {briefLoading ? "Refreshing..." : "Refresh"}
                                    </button>
                                </div>

                                {briefLoading ? (
                                    <div className="d-flex align-items-center gap-2 py-2">
                                        <div className="spinner-border spinner-border-sm text-primary" role="status" />
                                        <span className="text-muted small">Comparing your profile with open jobs...</span>
                                    </div>
                                ) : brief.opportunities?.length ? (
                                    <>
                                        {brief.topGaps?.length > 0 && (
                                            <div className="alert alert-light border mb-3">
                                                <span className="fw-semibold d-block mb-2">Top skills to build</span>
                                                <div className="d-flex flex-wrap gap-2">
                                                    {brief.topGaps.map((gap) => (
                                                        <span className="badge bg-warning bg-opacity-25 text-dark px-3 py-2" key={gap}>
                                                            {gap}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        <div className="row g-3">
                                            {brief.opportunities.slice(0, 3).map((opportunity) => (
                                                <div className="col-md-12" key={opportunity.jobId}>
                                                    <div className="border rounded-4 p-3">
                                                        <div className="d-flex justify-content-between align-items-start gap-3">
                                                            <div>
                                                                <h6 className="fw-bold mb-1">{opportunity.jobTitle}</h6>
                                                                <p className="text-muted small mb-2">
                                                                    {opportunity.companyName} · {opportunity.location}
                                                                </p>
                                                            </div>
                                                            <span className="badge bg-success bg-opacity-10 text-success px-3 py-2">
                                                                {opportunity.matchScore}% match
                                                            </span>
                                                        </div>
                                                        {opportunity.gaps?.length > 0 ? (
                                                            <div className="small">
                                                                <span className="fw-semibold">Close these gaps: </span>
                                                                {opportunity.gaps.join(", ")}
                                                            </div>
                                                        ) : (
                                                            <div className="small text-success">No major skill gaps detected.</div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <p className="text-muted mb-0">
                                        Add more skills or projects to unlock personalized gaps for published jobs.
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="card border-0 shadow-sm rounded-4 mb-4">
                            <div className="card-body p-4">
                                <h5 className="fw-semibold mb-3">My skills</h5>
                                {!profile.skills?.length ? (
                                    <p className="text-muted mb-0">Your skills will appear here.</p>
                                ) : (
                                    <div className="d-flex flex-wrap gap-2">
                                        {profile.skills.map((skill, index) => (
                                            <span
    key={skill._id || `${skill.name}-${index}`}
    className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill"
    style={{
        backgroundColor: "#eef4ff",
        color: "#315fba",
        fontSize: "0.85rem",
        fontWeight: "500",
        border: "1px solid #d6e4ff",
        transition: "all 0.2s ease"
    }}
>
    {skill.name}

    {skill._id && (
        <button
            type="button"
            className="d-flex align-items-center justify-content-center border-0 rounded-circle"
            style={{
                width: "18px",
                height: "18px",
                backgroundColor: "#d6e4ff",
                color: "#315fba",
                fontSize: "13px",
                lineHeight: "1",
                cursor: "pointer",
                padding: 0
            }}
            aria-label={`Remove ${skill.name}`}
            onClick={() => deleteSkill(skill._id)}
            onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#dc3545";
                e.currentTarget.style.color = "#fff";
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#d6e4ff";
                e.currentTarget.style.color = "#315fba";
            }}
        >
            &times;
        </button>
    )}
</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="card border-0 shadow-sm rounded-4">
                            <div className="card-body p-4">
                                <h5 className="fw-semibold mb-3">My projects</h5>
                                {!profile.projects?.length ? (
                                    <p className="text-muted mb-0">Your completed projects will appear here.</p>
                                ) : (
                                    <div className="row g-3">
                                        {profile.projects.map((item, index) => (
                                            <div className="col-12" key={item._id || `${item.title}-${index}`}>
                                                <div className="border rounded-4 p-3">
                                                    <div className="d-flex justify-content-between align-items-start gap-3">
                                                        <div>
                                                            <h6 className="fw-bold mb-1">{item.title}</h6>
                                                            {item.description && (
                                                                <p className="text-muted small mb-2">{item.description}</p>
                                                            )}
                                                            {item.technologies?.length > 0 && (
                                                                <div className="d-flex flex-wrap gap-1">
                                                                    {item.technologies.map((technology) => (
                                                                        <span className="badge bg-light text-dark border" key={technology}>
                                                                            {technology}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                        {item.link && (
                                                            <a
                                                                className="btn btn-sm btn-outline-primary"
                                                                href={item.link}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                aria-label={`Open ${item.title}`}
                                                            >
                                                                <FaExternalLinkAlt />
                                                            </a>
                                                        )}
                                                        {item._id && (
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-danger mt-2"
                                                                onClick={() => deleteProject(item._id)}
                                                            >
                                                                <FaTrash className="me-1" />
                                                                Remove
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Skills;
