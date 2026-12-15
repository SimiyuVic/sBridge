import { FaArrowRightToBracket } from "react-icons/fa6";
import { useSelector, useDispatch } from "react-redux";
import { authActions } from "../../store/auth.js";
import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { FaRobot } from "react-icons/fa";
import NotificationBell from "./NotificationBell.jsx";

const DashboardNavBar = () => {

    const backendLink = useSelector((state)=>state.prod.link);
    const user = useSelector((state)=>state.auth.user);
    //console.log(user);
    const dispatch = useDispatch();
    const redirect = useNavigate();
    const [subscriptionOpen, setSubscriptionOpen] = useState(false);
    const [phoneNumber, setPhoneNumber] = useState("");
    const [subscriptionLoading, setSubscriptionLoading] = useState(false);

    useEffect(()=>{
        const getDetails = async()=>{
            try{
                const response = await axios.get(`${backendLink}/api/v1/auth/user-details`, {
                    withCredentials: true
                });
                dispatch(authActions.login(response?.data?.user));
            }
            catch(error){
                toast.error(error.response?.data?.message);
            }
        }  

        if(!user){
            getDetails();
        }
    }, [backendLink, user, dispatch]);

    useEffect(() => {
        const refreshAfterAiUse = () => {
            axios.get(`${backendLink}/api/v1/auth/user-details`, {
                withCredentials: true
            })
                .then((response) => {
                    if (response.data.success) {
                        dispatch(authActions.login(response.data.user));
                    }
                })
                .catch(() => {});
        };
        window.addEventListener("aiUsageChanged", refreshAfterAiUse);
        return () => window.removeEventListener("aiUsageChanged", refreshAfterAiUse);
    }, [backendLink, dispatch]);

    const subscribeToAi = async (event) => {
        event.preventDefault();
        if (!phoneNumber.trim()) {
            toast.error("Enter an M-Pesa phone number");
            return;
        }
        try {
            setSubscriptionLoading(true);
            const response = await axios.post(
                `${backendLink}/api/v1/mpesa/ai-subscription`,
                { phoneNumber: phoneNumber.trim() },
                { withCredentials: true }
            );
            toast.success(response.data.message);
            setSubscriptionOpen(false);

            const paymentId = response.data.paymentId;
            if (paymentId) {
                let attempts = 0;
                const poll = window.setInterval(async () => {
                    attempts += 1;
                    try {
                        const statusResponse = await axios.get(
                            `${backendLink}/api/v1/mpesa/ai-subscription/status`,
                            { withCredentials: true }
                        );
                        const subscription = statusResponse.data.aiSubscription;
                        if (subscription?.status === "active") {
                            window.clearInterval(poll);
                            dispatch(authActions.login({
                                ...(user || {}),
                                aiSubscription: subscription
                            }));
                            toast.success("AI subscription activated");
                        }
                    } catch (pollError) {
                        console.error("Could not check AI payment status");
                    }
                    if (attempts >= 20) window.clearInterval(poll);
                }, 3000);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not start AI subscription payment");
        } finally {
            setSubscriptionLoading(false);
        }
    };

    //logout user
    const logoutUser = async()=>{
        try{
            const response = await axios.post(`${backendLink}/api/v1/auth/logout`, {}, {
                withCredentials: true
            });
            toast.success(response?.data?.message);
            dispatch(authActions.logout());
            redirect("/");
        }
        catch(error){
            toast.error(error.response?.data?.message);
        }
    }

    return (
        <div>
            <nav className="d-flex flex-column flex-md-row justify-content-between gap-3">
                <div className="text-light min-w-0">
                    <h5>
                        Welcome {user?.fullname}  {/* we will replace this with username */}
                    </h5>
                    <p className="small mb-1 text-break">
                        Your Email : { user?.email }
                    </p>
                    <p className="small mb-2">
                        Your Phone : { user?.phone }
                    </p>
                    <Link 
                    className="btn btn-primary"
                    to="/"
                    >
                        Home Page
                    </Link>
                </div>
                <div className="d-flex align-items-center align-self-start align-self-md-center flex-wrap gap-2">
                    {user?.role === "admin" ? (
                        <span className="badge bg-success px-3 py-2">AI unlimited</span>
                    ) : user?.aiSubscription?.status === "active"
                        && (!user.aiSubscription.subscribedUntil
                            || new Date(user.aiSubscription.subscribedUntil) > new Date()) ? (
                        <span className="badge bg-success px-3 py-2">AI subscribed</span>
                    ) : (
                        <button
                            type="button"
                            className="btn btn-light btn-sm d-flex align-items-center gap-2"
                            onClick={() => setSubscriptionOpen(true)}
                        >
                            <FaRobot />
                            {user?.aiSubscription?.trialUsesRemaining ?? 5} AI trial uses
                        </button>
                    )}
                    <NotificationBell />
                    <button
                    onClick={logoutUser}
                        className="btn"
                        style={{
                            backgroundColor: "#E8E085"
                        }}
                    >
                        Logout <span className="ms-3"> <FaArrowRightToBracket /> </span>
                    </button>
                </div>
            </nav>
            {subscriptionOpen && (
                <div
                    className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
                    style={{ background: "rgba(15, 23, 42, 0.55)", zIndex: 1090 }}
                    role="dialog"
                    aria-modal="true"
                    aria-label="AI subscription"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSubscriptionOpen(false);
                    }}
                >
                    <form
                        className="card border-0 shadow-lg rounded-4 w-100 p-4"
                        style={{ maxWidth: 440 }}
                        onSubmit={subscribeToAi}
                    >
                        <div className="d-flex align-items-center gap-2 mb-3">
                            <FaRobot className="text-primary" />
                            <h5 className="fw-bold mb-0">Monthly AI subscription</h5>
                        </div>
                        <p className="text-muted small">
                            Continue using AI matching, coaching, applicant review, admin insights, and job generation.
                            The configured monthly M-Pesa charge applies.
                        </p>
                        <label htmlFor="ai-mpesa-phone" className="form-label">M-Pesa phone number</label>
                        <input
                            id="ai-mpesa-phone"
                            type="tel"
                            className="form-control mb-3"
                            placeholder="e.g. 254712345678"
                            value={phoneNumber}
                            onChange={(event) => setPhoneNumber(event.target.value)}
                            required
                        />
                        <div className="d-flex justify-content-end gap-2">
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => setSubscriptionOpen(false)}
                                disabled={subscriptionLoading}
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary" disabled={subscriptionLoading}>
                                {subscriptionLoading ? "Starting..." : "Pay with M-Pesa"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

export default DashboardNavBar;