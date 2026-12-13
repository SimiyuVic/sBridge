import { useEffect, useState } from "react";
import { FaUserCircle, FaCamera } from "react-icons/fa";
import toast from "react-hot-toast";
import axios from "axios";
import { useSelector } from "react-redux";

const SeekerSettings = () => {

    const [preview, setPreview] = useState("");
    const [avatar, setAvatar] = useState("");
    const backendLink = useSelector((state) => state.prod.link);
    const userData = useSelector((state) => state.auth.user);
    const [loading, setLoading] = useState(false);
    const [profileLoading, setProfileLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [profile, setProfile] = useState({
        fullname: "",
        phone: "",
        location: "",
        bio: ""
    });
    const [passwordForm, setPasswordForm] = useState({
        password: "",
        newPassword: "",
        confirmPassword: ""
    });
    const [passwordLoading, setPasswordLoading] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setProfileLoading(true);
                const response = await axios.get(
                    `${backendLink}/api/v1/jobseeker/profile`,
                    { withCredentials: true }
                );
                const data = response.data.profile || {};
                setProfile({
                    fullname: data.fullname || "",
                    phone: data.phone || "",
                    location: data.location || "",
                    bio: data.bio || "",
                    skills: data.skills || [],
                    projects: data.projects || []
                });
            } catch (error) {
                toast.error(error.response?.data?.message || "Could not load your profile");
            } finally {
                setProfileLoading(false);
            }
        };
        fetchProfile();
    }, [backendLink]);

    const saveProfile = async (event) => {
        event.preventDefault();
        try {
            setSavingProfile(true);
            const response = await axios.patch(
                `${backendLink}/api/v1/jobseeker/profile`,
                profile,
                { withCredentials: true }
            );
            setProfile((current) => ({
                ...current,
                ...response.data.profile
            }));
            toast.success(response.data.message);
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not update profile");
        } finally {
            setSavingProfile(false);
        }
    };


    const handlePreview = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setAvatar(file);
        setPreview(URL.createObjectURL(file));
    }

    const handleAvatar = async () => {
        const imageUpload = new FormData();

        imageUpload.append("image", avatar);
        try {
            setLoading(true);
            const response = await axios.patch(`${backendLink}/api/v1/auth/change-avatar`, imageUpload, {
                withCredentials: true
            });
            toast.success(response?.data.message);
        } catch (error) {
            toast.error(error.response?.data.message);
            setLoading(false);
        }
        finally {
            setLoading(false);
        }
    }

    return (
        <div className="p-3">

            <div className="mb-4">
                <h3 className="fw-bold mb-1">Account Settings</h3>
                <p className="text-muted mb-0">
                    Manage your account details and preferences.
                </p>
            </div>

            {/* Company Logo */}
            <div className="card shadow-sm border-0 p-4 mb-4">

                <h5 className="fw-semibold mb-3">Company Logo</h5>

                <div className="d-flex align-items-center gap-4 flex-wrap">

                    {/* Profile Image Section */}
                    <div className="d-flex flex-column align-items-center">

                        <div
                            className="border rounded-circle d-flex align-items-center justify-content-center overflow-hidden shadow-sm"
                            style={{
                                width: "120px",
                                height: "120px",
                                background: "#f8f9fa"
                            }}
                        >
                            <label
                                htmlFor="profileFile"
                                className="w-100 h-100 d-flex align-items-center justify-content-center"
                                style={{ cursor: "pointer" }}
                            >
                                {
                                    preview ? (
                                        <img
                                            src={preview}
                                            className="w-100 h-100"
                                            style={{ objectFit: "cover" }}
                                        />
                                    ) : userData.avatar ? (
                                        <img
                                            src={userData?.avatar}
                                            className="w-100 h-100"
                                            style={{
                                                objectFit: "cover"
                                            }}
                                        />
                                    ) : (
                                        <FaUserCircle
                                            size={100}
                                            className="text-secondary"
                                        />
                                    )
                                }
                            </label>
                        </div>

                        <input
                            type="file"
                            id="profileFile"
                            className="d-none"
                            accept="image/*"
                            onChange={handlePreview}
                        />

                        {
                            !loading ? (
                                <button
                                    onClick={handleAvatar}
                                    type="button"
                                    className="btn btn-primary btn-sm mt-3"
                                >
                                    <FaCamera className="me-2" />
                                    Change Avatar
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled
                                    className="btn btn-warning btn-sm mt-3"
                                >
                                    <FaCamera className="me-2" />
                                    Uploading Image . . .
                                </button>
                            )
                        }

                    </div>

                    {/* Profile Information */}
                    <div className="flex-grow-1">

                        <div className="p-3 rounded-3 bg-light border">

                            <h5 className="mb-1 fw-bold">
                                Company Logo
                            </h5>

                            <p className="text-muted small mb-2">
                                Upload a Company Logo to help employers
                                recognize you.
                            </p>

                            <small className="text-muted">
                                Click on the picture to select a new image.
                            </small>

                        </div>

                    </div>

                </div>

            </div>

            {/* Personal Information */}
            <div className="border rounded-3 p-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-2">
                    <h5 className="fw-semibold mb-0">Profile completeness</h5>
                    <span className="badge bg-primary">
                        {Math.min(100, Math.round([
                            profile.fullname,
                            profile.phone,
                            profile.location,
                            profile.bio,
                            profile.skills?.length,
                            profile.projects?.length
                        ].filter(Boolean).length / 6 * 100))}%
                    </span>
                </div>
                <div className="progress" style={{ height: 8 }}>
                    <div
                        className="progress-bar"
                        role="progressbar"
                        style={{
                            width: `${Math.min(100, Math.round([
                                profile.fullname,
                                profile.phone,
                                profile.location,
                                profile.bio,
                                profile.skills?.length,
                                profile.projects?.length
                            ].filter(Boolean).length / 6 * 100))}%`
                        }}
                    ></div>
                </div>
            </div>

            <div className="border rounded-3 p-4 mb-4">

                <h5 className="fw-semibold mb-3">
                    Personal Information
                </h5>

                <form onSubmit={saveProfile}>
                    <div className="row">

                        <div className="col-md-6 mb-3">
                            <label className="form-label">Full Name</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Enter your full name"
                                value={profile.fullname}
                                disabled={profileLoading}
                                onChange={(event) => setProfile({ ...profile, fullname: event.target.value })}
                            />
                        </div>

                        <div className="col-md-6 mb-3">
                            <label className="form-label">Email Address</label>
                            <input
                                type="email"
                                className="form-control"
                                placeholder="Enter your email address"
                                value={userData?.email || ""}
                                disabled
                            />
                        </div>

                        <div className="col-md-6 mb-3">
                            <label className="form-label">Phone Number</label>
                            <input
                                type="tel"
                                className="form-control"
                                placeholder="Enter your phone number"
                                value={profile.phone}
                                disabled={profileLoading}
                                onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
                            />
                        </div>

                        <div className="col-md-6 mb-3">
                            <label className="form-label">Location</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. Nairobi, Kenya"
                                value={profile.location}
                                disabled={profileLoading}
                                onChange={(event) => setProfile({ ...profile, location: event.target.value })}
                            />
                        </div>

                        <div className="col-12 mb-3">
                            <label className="form-label">Professional Bio</label>
                            <textarea
                                className="form-control"
                                rows="4"
                                maxLength={1500}
                                placeholder="Tell employers about your experience and interests..."
                                value={profile.bio}
                                disabled={profileLoading}
                                onChange={(event) => setProfile({ ...profile, bio: event.target.value })}
                            ></textarea>
                        </div>

                    </div>

                    <button
                        type="submit"
                        className="btn text-white"
                        style={{ backgroundColor: "#3368A0" }}
                        disabled={profileLoading || savingProfile}
                    >
                        {savingProfile ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                Saving...
                            </>
                        ) : "Save Changes"}
                    </button>
                </form>

            </div>

            {/* Change Password */}
            <div className="border rounded-3 p-4 mb-4">

                <h5 className="fw-semibold mb-3">
                    Change Password
                </h5>

                <form onSubmit={async (event) => {
                    event.preventDefault();
                    try {
                        setPasswordLoading(true);
                        const response = await axios.patch(
                            `${backendLink}/api/v1/auth/change-password`,
                            passwordForm,
                            { withCredentials: true }
                        );
                        setPasswordForm({ password: "", newPassword: "", confirmPassword: "" });
                        toast.success(response.data.message);
                    } catch (error) {
                        toast.error(error.response?.data?.message || "Could not change password");
                    } finally {
                        setPasswordLoading(false);
                    }
                }}>

                    <div className="mb-3">
                        <label className="form-label">Current Password</label>
                        <input
                            type="password"
                            className="form-control"
                            placeholder="Enter current password"
                            value={passwordForm.password}
                            onChange={(event) => setPasswordForm({ ...passwordForm, password: event.target.value })}
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">New Password</label>
                        <input
                            type="password"
                            className="form-control"
                            placeholder="Enter new password"
                            value={passwordForm.newPassword}
                            onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })}
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Confirm New Password</label>
                        <input
                            type="password"
                            className="form-control"
                            placeholder="Confirm new password"
                            value={passwordForm.confirmPassword}
                            onChange={(event) => setPasswordForm({ ...passwordForm, confirmPassword: event.target.value })}
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn text-white"
                        style={{ backgroundColor: "#3368A0" }}
                        disabled={passwordLoading}
                    >
                        {passwordLoading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                Updating...
                            </>
                        ) : "Update Password"}
                    </button>

                </form>

            </div>

        </div>
    );
};

export default SeekerSettings;
