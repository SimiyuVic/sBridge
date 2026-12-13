import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { FaPaperPlane, FaArrowLeft } from "react-icons/fa";

const Messages = () => {
    const { applicationId } = useParams();
    const backendLink = useSelector((state) => state.prod.link);
    const user = useSelector((state) => state.auth.user);
    const role = typeof user === "string" ? user : user?.role;
    const [application, setApplication] = useState(null);
    const [messages, setMessages] = useState([]);
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef(null);

    const basePath =
        role === "employer"
            ? "/api/v1/employer"
            : "/api/v1/jobseeker";

    const fetchMessages = async () => {
        try {
            setLoading(true);
            const response = await axios.get(
                `${backendLink}${basePath}/messages/${applicationId}`,
                { withCredentials: true }
            );
            setApplication(response.data.application);
            setMessages(response.data.messages || []);
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not load messages");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (applicationId && basePath) fetchMessages();
    }, [backendLink, applicationId, basePath]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = async (event) => {
        event.preventDefault();
        const cleanContent = content.trim();
        if (!cleanContent) return;

        try {
            setSending(true);
            const response = await axios.post(
                `${backendLink}${basePath}/messages/${applicationId}`,
                { content: cleanContent },
                { withCredentials: true }
            );
            setMessages((current) => [...current, response.data.data]);
            setContent("");
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not send the message");
        } finally {
            setSending(false);
        }
    };

    const backPath = role === "employer" ? "/employer/applicants" : "/job-seeker/applications";

    return (
        <div className="p-3 p-md-4">
            <Link to={backPath} className="btn btn-link text-decoration-none px-0 mb-3">
                <FaArrowLeft className="me-2" />
                Back
            </Link>

            <div className="card border-0 shadow-sm rounded-4 overflow-hidden" style={{ maxHeight: "calc(100vh - 180px)" }}>
                <div className="card-header bg-white border-0 p-4">
                    <h4 className="fw-bold mb-1">Application conversation</h4>
                    {application?.job && (
                        <p className="text-muted small mb-0">
                            {application.job.jobTitle}
                            {role === "employer" && application.applicant
                                ? ` · ${application.applicant.fullname}`
                                : application.employer
                                    ? ` · ${application.employer.fullname}`
                                    : ""}
                        </p>
                    )}
                </div>

                {loading ? (
                    <div className="d-flex align-items-center justify-content-center gap-3 p-5">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading messages...</span>
                        </div>
                        <span className="fw-semibold">Loading conversation...</span>
                    </div>
                ) : (
                    <>
                        <div className="flex-grow-1 p-4 bg-light" style={{ minHeight: 300, maxHeight: 430, overflowY: "auto" }}>
                            {messages.length === 0 ? (
                                <div className="text-center text-muted py-5">
                                    <p className="mb-0">No messages yet. Start the conversation.</p>
                                </div>
                            ) : messages.map((message) => {
                                const isMine = String(message.sender?._id || message.sender) === String(user?._id);

                                return (
                                    <div
                                        className={`d-flex mb-3 ${isMine ? "justify-content-end" : "justify-content-start"}`}
                                        key={message._id}
                                    >
                                        <div
                                            className={`rounded-4 px-3 py-2 ${isMine ? "bg-primary text-white" : "bg-white border"}`}
                                            style={{ maxWidth: "75%", whiteSpace: "pre-wrap" }}
                                        >
                                            {!isMine && (
                                                <small className="fw-semibold d-block mb-1">
                                                    {message.sender?.fullname || "User"}
                                                </small>
                                            )}
                                            {message.content}
                                            <small className={`d-block mt-1 ${isMine ? "text-white-50" : "text-muted"}`}>
                                                {new Date(message.createdAt).toLocaleTimeString([], {
                                                    hour: "2-digit",
                                                    minute: "2-digit"
                                                })}
                                            </small>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef}></div>
                        </div>

                        <form className="card-footer bg-white border-0 p-3" onSubmit={sendMessage}>
                            <div className="input-group">
                                <textarea
                                    className="form-control"
                                    rows="2"
                                    maxLength={3000}
                                    placeholder="Write a message..."
                                    value={content}
                                    disabled={sending}
                                    onChange={(event) => setContent(event.target.value)}
                                ></textarea>
                                <button type="submit" className="btn btn-primary px-3" disabled={sending || !content.trim()}>
                                    {sending ? (
                                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                    ) : (
                                        <FaPaperPlane />
                                    )}
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
};

export default Messages;
