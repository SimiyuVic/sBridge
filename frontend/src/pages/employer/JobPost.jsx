import { useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FaRobot } from "react-icons/fa";

const JobPost = () => {

    const [jobTitle, setJobTitle] = useState("");
    const [location, setLocation] = useState("");
    const [employmentType, setType] = useState("");
    const [jobDescription, setDecription] = useState("");
    const [jobRequirements, setRequirements] = useState("");
    const [experience, setExperience] = useState("");
    const [deadline, setDeadline] = useState();
    const [requiredSkillInput, setRequiredSkillInput] = useState("");
    const [requiredSkills, setRequiredSkills] = useState([]);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);

    const backendLink = useSelector((state) => state.prod.link);
    const redirect = useNavigate();

    const addRequiredSkill = (event) => {
        event.preventDefault();
        const skill = requiredSkillInput.trim();
        if (!skill) return;
        if (requiredSkills.some((item) => item.toLowerCase() === skill.toLowerCase())) return;
        if (requiredSkills.length >= 20) {
            toast.error("A maximum of 20 required skills can be added");
            return;
        }
        setRequiredSkills((current) => [...current, skill]);
        setRequiredSkillInput("");
    };

    const createJob = async (e) => {
        e.preventDefault();
        const jobDetails = { jobTitle, location, employmentType, jobDescription, jobRequirements, experience, deadline, requiredSkills };
        try {
            setLoading(true);
            const response = await axios.post(`${backendLink}/api/v1/employer/post-job`, jobDetails, {
                withCredentials: true
            });

            redirect("/employer/jobs")
            toast.success(response.data.message);
        }
        catch (error) {
            //console.log(error.response)
            toast.error(error.response.data?.message);
            setLoading(false);
        }
        finally {
            setLoading(false);
        }
    }

    const generateJobDraft = async () => {
        if (!jobTitle.trim()) {
            toast.error("Enter a job title first");
            return;
        }
        try {
            setGenerating(true);
            const response = await axios.post(
                `${backendLink}/api/v1/ai/employer/jobs/generate`,
                {
                    jobTitle,
                    location,
                    employmentType,
                    experience,
                    notes: `${jobDescription}\n${jobRequirements}`
                },
                { withCredentials: true }
            );
            const draft = response.data.draft || {};
            setDecription(draft.jobDescription || jobDescription);
            setRequirements(draft.jobRequirements || jobRequirements);
            setRequiredSkills(draft.requiredSkills || requiredSkills);
            if (draft.experience) setExperience(draft.experience);
            window.dispatchEvent(new Event("aiUsageChanged"));
            toast.success("AI job draft generated");
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not generate an AI job draft");
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="p-3">
            <div className="mb-4">
                <h3 className="fw-bold mb-1">Post a Job</h3>
                <p className="text-muted mb-0">
                    Create a job opportunity for candidates on SkillBridge.
                </p>
            </div>

            <form onSubmit={createJob}>
                <div className="border rounded-3 p-3">
                    <div className="d-flex justify-content-end mb-3">
                        <button
                            type="button"
                            className="btn btn-outline-dark"
                            onClick={generateJobDraft}
                            disabled={generating}
                        >
                            <FaRobot className="me-2" />
                            {generating ? "Generating draft..." : "Generate job with AI"}
                        </button>
                    </div>
                    <div className="mb-3">
                        <label className="form-label">Job Title</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="e.g. Frontend Developer"
                            value={jobTitle}
                            onChange={(e) => setJobTitle(e.target.value)}
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Location</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="e.g. Nairobi, Kenya"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Employment Type</label>
                        <select
                            className="form-select"
                            value={employmentType}
                            onChange={(e) => setType(e.target.value)}
                        >
                            <option value="">Select employment type</option>
                            <option value="Full-time">Full-time</option>
                            <option value="Part-time">Part-time</option>
                            <option value="Contract">Contract</option>
                            <option value="Internship">Internship</option>
                            <option value="Temporary">Temporary</option>
                        </select>
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Job Description</label>
                        <textarea
                            className="form-control"
                            rows="8"
                            placeholder="Describe the role and responsibilities..."
                            value={jobDescription}
                            onChange={(e) => setDecription(e.target.value)}
                        ></textarea>
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Requirements</label>
                        <textarea
                            className="form-control"
                            rows="8"
                            placeholder="List the required skills and qualifications..."
                            value={jobRequirements}
                            onChange={(e) => setRequirements(e.target.value)}
                        ></textarea>
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Required skills / keywords</label>
                        <div className="d-flex gap-2">
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. React, SQL, Communication"
                                value={requiredSkillInput}
                                maxLength={100}
                                onChange={(event) => setRequiredSkillInput(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") addRequiredSkill(event);
                                }}
                            />
                            <button type="button" className="btn btn-outline-primary" onClick={addRequiredSkill}>
                                Add
                            </button>
                        </div>
                        {requiredSkills.length > 0 ? (
                            <div className="d-flex flex-wrap gap-2 mt-3">
                                {requiredSkills.map((skill) => (
                                    <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-2 d-flex align-items-center gap-2" key={skill}>
                                        {skill}
                                        <button
                                            type="button"
                                            className="btn-close"
                                            aria-label={`Remove ${skill}`}
                                            onClick={() => setRequiredSkills((current) => current.filter((item) => item !== skill))}
                                        />
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <small className="text-muted d-block mt-2">
                                Add 3-10 precise skills or keywords. AI will compare these with candidate profiles and applications.
                            </small>
                        )}
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Required Experience</label>
                        <select
                            className="form-select"
                            value={experience}
                            onChange={(e) => setExperience(e.target.value)}
                        >
                            <option value="">Select experience level</option>
                            <option value="No experience">No experience</option>
                            <option value="Less than 1 year">Less than 1 year</option>
                            <option value="1-2 years">1-2 years</option>
                            <option value="3-5 years">3-5 years</option>
                            <option value="5+ years">5+ years</option>
                        </select>
                    </div>

                    <div className="mb-4">
                        <label className="form-label">Application Deadline</label>
                        <input
                            type="date"
                            className="form-control"
                            value={deadline}
                            onChange={(e) => setDeadline(e.target.value)}
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn text-white px-4"
                        style={{ backgroundColor: "#3368A0" }}
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                Publishing Job...
                            </>
                        ) : "Publish Job"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default JobPost;