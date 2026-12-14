import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { FaBell, FaCheckDouble } from "react-icons/fa";
import { Link } from "react-router-dom";

const NotificationBell = () => {
    const backendLink = useSelector((state) => state.prod.link);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef(null);

    const fetchNotifications = async () => {
        try {
            const response = await axios.get(
                `${backendLink}/api/v1/notifications?limit=20`,
                { withCredentials: true }
            );
            setNotifications(response.data.notifications || []);
            setUnreadCount(response.data.unreadCount || 0);
        } catch (error) {
            console.error("Could not load notifications:", error);
        }
    };

    useEffect(() => {
        fetchNotifications();
        const interval = window.setInterval(fetchNotifications, 30000);
        return () => window.clearInterval(interval);
    }, [backendLink]);

    useEffect(() => {
        const closeDropdown = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", closeDropdown);
        return () => document.removeEventListener("mousedown", closeDropdown);
    }, []);

    const markRead = async (notification) => {
        if (notification.isRead) return;

        try {
            await axios.patch(
                `${backendLink}/api/v1/notifications/${notification._id}/read`,
                {},
                { withCredentials: true }
            );
            setNotifications((current) =>
                current.map((item) =>
                    item._id === notification._id
                        ? { ...item, isRead: true, readAt: new Date().toISOString() }
                        : item
                )
            );
            setUnreadCount((current) => Math.max(current - 1, 0));
        } catch (error) {
            console.error("Could not mark notification read:", error);
        }
    };

    const markAllRead = async () => {
        try {
            await axios.patch(
                `${backendLink}/api/v1/notifications/read-all`,
                {},
                { withCredentials: true }
            );
            setNotifications((current) =>
                current.map((item) => ({
                    ...item,
                    isRead: true,
                    readAt: item.readAt || new Date().toISOString()
                }))
            );
            setUnreadCount(0);
        } catch (error) {
            console.error("Could not mark notifications read:", error);
        }
    };

    return (
        <div className="position-relative" ref={dropdownRef}>
            <button
                type="button"
                className="btn btn-light position-relative rounded-circle d-flex align-items-center justify-content-center"
                style={{ width: 44, height: 44 }}
                aria-label={`${unreadCount} unread notifications`}
                aria-expanded={open}
                onClick={() => setOpen((current) => !current)}
            >
                <FaBell />
                {unreadCount > 0 && (
                    <span
                        className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                        style={{ fontSize: 10 }}
                    >
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div
                    className="card border-0 shadow-lg position-absolute end-0 mt-2"
                    style={{ width: "min(380px, calc(100vw - 32px))", zIndex: 1080 }}
                >
                    <div className="card-header bg-white d-flex justify-content-between align-items-center px-3 py-3">
                        <h6 className="fw-bold mb-0">Notifications</h6>
                        {unreadCount > 0 && (
                            <button type="button" className="btn btn-link btn-sm text-decoration-none" onClick={markAllRead}>
                                <FaCheckDouble className="me-1" />
                                Mark all read
                            </button>
                        )}
                    </div>
                    <div style={{ maxHeight: 420, overflowY: "auto" }}>
                        {notifications.length === 0 ? (
                            <div className="text-center text-muted p-4">
                                <FaBell className="mb-2" />
                                <p className="mb-0 small">No notifications yet.</p>
                            </div>
                        ) : (
                            notifications.map((notification) => (
                                <Link
                                    key={notification._id}
                                    to={notification.link || "#"}
                                    className={`d-block text-decoration-none px-3 py-3 border-bottom ${
                                        notification.isRead ? "bg-white" : "bg-primary bg-opacity-10"
                                    }`}
                                    onClick={() => {
                                        markRead(notification);
                                        setOpen(false);
                                    }}
                                >
                                    <div className="d-flex justify-content-between gap-3">
                                        <div>
                                            <div className="fw-semibold text-dark small">{notification.title}</div>
                                            <div className="text-muted small mt-1">{notification.message}</div>
                                        </div>
                                        {!notification.isRead && (
                                            <span className="bg-primary rounded-circle flex-shrink-0 mt-1" style={{ width: 8, height: 8 }} />
                                        )}
                                    </div>
                                    <small className="text-muted d-block mt-2">
                                        {new Date(notification.createdAt).toLocaleString()}
                                    </small>
                                </Link>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;
