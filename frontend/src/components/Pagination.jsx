import { FaArrowLeft, FaArrowRight } from "react-icons/fa";

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;

    const pages = [];
    for (let page = 1; page <= totalPages; page += 1) {
        if (
            page === 1 ||
            page === totalPages ||
            (page >= currentPage - 1 && page <= currentPage + 1)
        ) {
            pages.push(page);
        } else if (
            pages.length > 0 &&
            pages[pages.length - 1] !== "..."
        ) {
            pages.push("...");
        }
    }

    return (
        <nav className="d-flex flex-wrap justify-content-center align-items-center gap-2 mt-4" aria-label="Pagination">
            <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
            >
                <FaArrowLeft className="me-2" />
                Previous
            </button>
            {pages.map((page, index) =>
                page === "..." ? (
                    <span className="px-2 text-muted" key={`ellipsis-${index}`}>...</span>
                ) : (
                    <button
                        type="button"
                        className={`btn btn-sm ${page === currentPage ? "btn-primary" : "btn-outline-primary"}`}
                        onClick={() => onPageChange(page)}
                        aria-current={page === currentPage ? "page" : undefined}
                        key={page}
                    >
                        {page}
                    </button>
                )
            )}
            <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
            >
                Next
                <FaArrowRight className="ms-2" />
            </button>
        </nav>
    );
};

export default Pagination;
