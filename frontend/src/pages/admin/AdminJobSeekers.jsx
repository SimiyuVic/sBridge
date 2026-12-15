
import axios from "axios";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import Pagination from "../../components/Pagination";

const AdminJobSeeker = () => {

    const backendLink = useSelector((state) => state.prod.link);

    const [jobseekers, setJobSeekers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const accountsPerPage = 10;

    // Fetch all job seekers
    useEffect(() => {

        const fetchJobSeekers = async () => {
            try {
                setLoading(true);

                const response = await axios.get(
                    `${backendLink}/api/v1/admin/all-users`,
                    {
                        withCredentials: true
                    }
                );

                setJobSeekers(
                    response?.data?.allUsers?.jobSeeker || []
                );

            } catch (error) {

                toast.error(
                    error?.response?.data?.message ||
                    "Cannot fetch job seekers right now"
                );

            } finally {
                setLoading(false);
            }
        };

        fetchJobSeekers();

    }, [backendLink]);

    // Search job seekers
    const filteredJobSeekers = jobseekers.filter((seeker) =>
        [seeker.fullname, seeker.email, seeker.phone, seeker.location]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(search.trim().toLowerCase())
    );

    // Pagination
    const totalPages = Math.ceil(
        filteredJobSeekers.length / accountsPerPage
    );

    const paginatedJobSeekers = filteredJobSeekers.slice(
        (currentPage - 1) * accountsPerPage,
        currentPage * accountsPerPage
    );

    // Suspend or activate account
    const updateAccount = async (seeker, action) => {

        const reason = action === "suspend"
            ? window.prompt("Optional suspension reason:", "")
            : "";

        if (action === "suspend" && reason === null) return;

        try {
            const response = await axios.patch(
                `${backendLink}/api/v1/admin/users/${seeker._id}/status`,
                { action, reason },
                { withCredentials: true }
            );

            setJobSeekers((current) =>
                current.map((item) =>
                    item._id === seeker._id
                        ? { ...item, isSuspended: action === "suspend" }
                        : item
                )
            );

            toast.success(response.data.message);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Could not update account"
            );
        }
    };

    // Delete account
    const deleteAccount = async (seeker) => {

        if (!window.confirm(
            `Delete ${seeker.fullname}'s account and their applications?`
        )) return;

        try {
            await axios.delete(
                `${backendLink}/api/v1/admin/users/${seeker._id}`,
                { withCredentials: true }
            );

            setJobSeekers((current) =>
                current.filter((item) => item._id !== seeker._id)
            );

            toast.success("Account deleted successfully");

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Could not delete account"
            );
        }
    };

    return (
        <div className="p-3">

            {/* Page Header */}
            <div className="mb-4">
                <h3 className="fw-bold mb-1">Job Seekers</h3>

                <p className="text-muted mb-0">
                    Manage registered candidates and their accounts on SkillBridge.
                </p>
            </div>

            {/* Summary Cards */}
            <div className="row g-3 mb-4">

                {/* Total Job Seekers */}
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm rounded-3 h-100">
                        <div className="card-body p-4">

                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <p className="text-muted small mb-2">
                                        Total Job Seekers
                                    </p>

                                    <h3 className="fw-bold mb-0">
                                        {jobseekers.length}
                                    </h3>
                                </div>

                                <div
                                    className="rounded-3 p-3"
                                    style={{
                                        backgroundColor: "#eaf1f8",
                                        color: "#133458"
                                    }}
                                >
                                    <i className="bi bi-people fs-4"></i>
                                </div>
                            </div>

                            <small className="text-muted d-block mt-3">
                                Registered candidate accounts
                            </small>

                        </div>
                    </div>
                </div>

                {/* Active Accounts */}
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm rounded-3 h-100">
                        <div className="card-body p-4">

                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <p className="text-muted small mb-2">
                                        Active Accounts
                                    </p>

                                    <h3 className="fw-bold mb-0">
                                        {jobseekers.filter(
                                            seeker => !seeker.isSuspended
                                        ).length}
                                    </h3>
                                </div>

                                <div className="rounded-3 p-3 bg-success bg-opacity-10 text-success">
                                    <i className="bi bi-person-check fs-4"></i>
                                </div>
                            </div>

                            <small className="text-muted d-block mt-3">
                                Active candidate accounts
                            </small>

                        </div>
                    </div>
                </div>

                {/* Suspended Accounts */}
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm rounded-3 h-100">
                        <div className="card-body p-4">

                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <p className="text-muted small mb-2">
                                        Suspended Accounts
                                    </p>

                                    <h3 className="fw-bold mb-0">
                                        {jobseekers.filter(
                                            seeker => seeker.isSuspended
                                        ).length}
                                    </h3>
                                </div>

                                <div className="rounded-3 p-3 bg-danger bg-opacity-10 text-danger">
                                    <i className="bi bi-person-x fs-4"></i>
                                </div>
                            </div>

                            <small className="text-muted d-block mt-3">
                                Suspended candidate accounts
                            </small>

                        </div>
                    </div>
                </div>

            </div>

            {/* Job Seekers Table */}
            <div className="card border-0 shadow-sm rounded-3">

                <div className="card-body p-0">

                    {/* Table Header */}
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 p-4 border-bottom">

                        <div>
                            <h5 className="fw-bold mb-1">
                                All Job Seekers
                            </h5>

                            <small className="text-muted">
                                View and manage registered candidate accounts.
                            </small>
                        </div>

                        <span
                            className="badge px-3 py-2 rounded-pill"
                            style={{
                                backgroundColor: "#eaf1f8",
                                color: "#133458"
                            }}
                        >
                            {jobseekers.length} Candidates
                        </span>

                    </div>

                    {/* Loading, Data or Empty State */}
                    {loading ? (

                        <div className="text-center py-5">
                            <div className="spinner-border text-primary"></div>

                            <p className="text-muted mt-3 mb-0">
                                Loading job seekers...
                            </p>
                        </div>

                    ) : jobseekers.length > 0 ? (

                        <>
                            {/* Search */}
                            <div className="p-4 border-bottom">
                                <input
                                    type="search"
                                    className="form-control"
                                    placeholder="Search candidate name, email, phone, or location"
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                />
                            </div>

                            {/* Table */}
                            <div className="table-responsive">

                                <table className="table table-hover align-middle mb-0">

                                    <thead style={{ backgroundColor: "#f8fafc" }}>
                                        <tr>
                                            <th className="ps-4 py-3 text-muted small">
                                                #
                                            </th>

                                            <th className="py-3 text-muted small">
                                                CANDIDATE
                                            </th>

                                            <th className="py-3 text-muted small">
                                                EMAIL ADDRESS
                                            </th>

                                            <th className="py-3 text-muted small">
                                                PHONE NUMBER
                                            </th>

                                            <th className="py-3 text-muted small">
                                                STATUS
                                            </th>

                                            <th className="py-3 text-muted small text-end pe-4">
                                                ACTIONS
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {paginatedJobSeekers.length > 0 ? (

                                            paginatedJobSeekers.map((seeker, index) => (

                                                <tr key={seeker._id}>

                                                    <td className="ps-4 text-muted">
                                                        {(currentPage - 1) * accountsPerPage + index + 1}
                                                    </td>

                                                    <td>
                                                        <div className="d-flex align-items-center gap-3">

                                                            <div
                                                                className="rounded-circle d-flex align-items-center justify-content-center fw-bold"
                                                                style={{
                                                                    width: "42px",
                                                                    height: "42px",
                                                                    minWidth: "42px",
                                                                    backgroundColor: "#eaf1f8",
                                                                    color: "#133458"
                                                                }}
                                                            >
                                                                {seeker.fullname?.charAt(0)?.toUpperCase()}
                                                            </div>

                                                            <div>
                                                                <div className="fw-semibold text-dark">
                                                                    {seeker.fullname}
                                                                </div>

                                                                <small className="text-muted">
                                                                    Job Seeker
                                                                </small>
                                                            </div>

                                                        </div>
                                                    </td>

                                                    <td>
                                                        <span className="text-muted">
                                                            {seeker.email}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <span className="text-muted">
                                                            {seeker.phone || "Not provided"}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        {seeker.isSuspended ? (

                                                            <span className="badge rounded-pill bg-danger bg-opacity-10 text-danger px-3 py-2">
                                                                Suspended
                                                            </span>

                                                        ) : (

                                                            <span className="badge rounded-pill bg-success bg-opacity-10 text-success px-3 py-2">
                                                                Active
                                                            </span>

                                                        )}
                                                    </td>

                                                    <td className="text-end pe-4">
                                                        <div className="d-flex justify-content-end gap-2">

                                                            {/* Suspend / Activate */}
                                                            <button
                                                                className="btn btn-sm btn-outline-warning"
                                                                onClick={() => updateAccount(
                                                                    seeker,
                                                                    seeker.isSuspended ? "activate" : "suspend"
                                                                )}
                                                            >
                                                                <i className="bi bi-person-slash me-1"></i>

                                                                {seeker.isSuspended ? "Activate" : "Suspend"}
                                                            </button>

                                                            {/* Delete */}
                                                            <button
                                                                className="btn btn-sm btn-outline-danger"
                                                                onClick={() => deleteAccount(seeker)}
                                                            >
                                                                <i className="bi bi-trash me-1"></i>
                                                                Delete
                                                            </button>

                                                        </div>
                                                    </td>

                                                </tr>

                                            ))

                                        ) : (

                                            <tr>
                                                <td colSpan="6" className="text-center py-5">
                                                    <i className="bi bi-search fs-1 text-muted"></i>

                                                    <p className="text-muted mt-3 mb-0">
                                                        No job seekers match your search.
                                                    </p>
                                                </td>
                                            </tr>

                                        )}

                                    </tbody>

                                </table>

                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="p-3">
                                    <Pagination
                                        currentPage={currentPage}
                                        totalPages={totalPages}
                                        onPageChange={(page) => setCurrentPage(page)}
                                    />
                                </div>
                            )}

                        </>

                    ) : (

                        <div className="text-center py-5">
                            <i className="bi bi-people fs-1 text-muted"></i>

                            <h6 className="fw-bold mt-3">
                                No job seekers found
                            </h6>

                            <p className="text-muted mb-0">
                                Registered candidates will appear here.
                            </p>
                        </div>

                    )}

                </div>
            </div>

        </div>
    );
};

export default AdminJobSeeker;