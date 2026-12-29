import React, { useEffect, useState } from "react";
import { BookA, Search, Eye, BookOpen, Plus, X, Library } from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import { toggleReadBookPopup, toggleRecordBookPopup, toggleAddBookPopup } from "../store/slices/popUpSlice";
import toast from "react-hot-toast";
import { fetchAllBorrows, resetBorrowSlice } from "../store/slices/borrowSlice";
import { fetchBooks, resetBookSlice } from "../store/slices/bookSlice";

import AddBookPopup from "../popups/AddBookPopup";
import RecordBookPopup from "../popups/RecordBookPopup";
import ReadBookPopup from "../popups/ReadBookPopup";
import useDebouncedValue from "../hooks/useDebouncedValue";

import PageHeader from "./ui/PageHeader";

import { C } from "../constants/theme";
import SearchBox from "./ui/SearchBox";
import Button from "./ui/Button";
import EmptyState from "./ui/EmptyState";
import StatChips from "./ui/StatChips";
import Spinner from "./ui/Spinner";
const BookManagement = () => {
  const dispatch = useDispatch();

  const { loading, error, message, books = [] } = useSelector((state) => state.books || {});
  const { isAuthenticated, user } = useSelector((state) => state.auth || {});
  const { recordBookPopup, readBookPopup, addBookPopup } = useSelector((state) => state.popup || {});
  const { error: borrowError, message: borrowMessage } = useSelector((state) => state.borrow || {});

  const [readBook, setReadBook] = useState({});
  const [borrowBookId, setBorrowBookId] = useState("");
  const [searchedKeyword, setSearchedKeyword] = useState("");
  const [mounted, setMounted] = useState(false);

  const isAdmin = user?.role === "admin";

  const openReadBookPopup = (id) => {
    const book = books.find((b) => b._id === id);
    setReadBook(book || {});
    dispatch(toggleReadBookPopup());
  };

  const openRecordBookPopup = (bookId) => {
    setBorrowBookId(bookId);
    dispatch(toggleRecordBookPopup());
  };

  useEffect(() => {
    dispatch(fetchBooks());
    setTimeout(() => setMounted(true), 60);
  }, [dispatch]);

  useEffect(() => {
    if (message || borrowMessage) {
      toast.success(message || borrowMessage);
      dispatch(fetchBooks());
      if (isAdmin) dispatch(fetchAllBorrows());
      dispatch(resetBookSlice());
      dispatch(resetBorrowSlice());
    }
    if (error || borrowError) {
      toast.error(error || borrowError);
      dispatch(resetBookSlice());
      dispatch(resetBorrowSlice());
    }
  }, [dispatch, message, error, borrowMessage, borrowError, isAdmin]);

  const keyword = useDebouncedValue(searchedKeyword);
  const searchedBooks = books.filter((book) =>
    book.title?.toLowerCase().includes(keyword.toLowerCase())
  );

  const available = books.filter((b) => b.quantity > 0).length;
  const outOfStock = books.filter((b) => b.quantity === 0).length;

  return (
    <>
      <div className="page min-h-full bg-cream">
        {/* ── Page header ── */}
        <PageHeader
          eyebrow={isAdmin ? "Admin" : "Student"}
          title={isAdmin ? "Book Management" : "Library Catalog"}
          subtitle={isAdmin ? "Manage and view all available books in the library" : "Browse all books available for borrowing"}
        />

        {/* ── Stat chips + controls row ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 20,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(10px)",
            transition: "opacity 0.4s ease 80ms, transform 0.4s ease 80ms",
          }}
        >
          {/* Stat chips */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <StatChips items={[
              { label: "Total Books", value: books.length, bg: C.bgCard, border: C.border, color: C.textPrimary },
              { label: "Available", value: available, bg: C.successTint, border: C.successLine, color: C.success },
              ...(outOfStock > 0
                ? [{ label: "Out of Stock", value: outOfStock, bg: C.dangerTint, border: C.dangerLine, color: C.red }]
                : []),
            ]} />
          </div>

          {/* Right controls */}
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <SearchBox
              value={searchedKeyword}
              onChange={setSearchedKeyword}
              placeholder="Search by title…"
              label="Search books by title"
              className="w-full sm:w-64"
            />

            {/* Add Book button (admin only) */}
            {isAuthenticated && isAdmin && (
              <Button onClick={() => dispatch(toggleAddBookPopup())} icon={Plus}>
                Add New Book
              </Button>
            )}
          </div>
        </div>

        {/* ── Table card ── */}
        <div
          style={{
            background: C.bgCard,
            border: `1.5px solid ${C.border}`,
            borderRadius: "var(--radius-lg)",
            boxShadow: "var(--shadow-soft)",
            overflow: "hidden",
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(16px)",
            transition: "opacity 0.5s ease 160ms, transform 0.5s ease 160ms",
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <table className="rtable-cards" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: C.bgDeep, borderBottom: `1.5px solid ${C.border}` }}>
                  {["#", "Book", "Author", "Category", "Price", "Qty", "Status", "Actions"].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 18px", textAlign: "left",
                        fontSize: "var(--fs-label)", fontWeight: 600, letterSpacing: "var(--tracking-eyebrow)",
                        textTransform: "uppercase", color: C.textFaint,
                        fontFamily: "var(--font-sans)", whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} style={{ padding: "60px 0", textAlign: "center" }}>
                      <Spinner className="py-0" />
                    </td>
                  </tr>
                ) : searchedBooks.length === 0 ? (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState
                        icon={BookA}
                        title={keyword ? "No books match your search" : "No books in the catalog"}
                        description={keyword ? "Try a different keyword." : isAdmin ? "Add your first book to get started." : "Check back later."}
                        action={isAdmin && !keyword ? <Button icon={Plus} onClick={() => dispatch(toggleAddBookPopup())}>Add New Book</Button> : undefined}
                      />
                    </td>
                  </tr>
                ) : (
                  searchedBooks.map((book, index) => (
                    <tr
                      key={book._id}
                      style={{ borderBottom: `1px solid ${C.border}`, transition: "background 0.15s" }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = C.bgDeep)}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      {/* # */}
                      <td data-label="#" data-hide-sm style={{ padding: "14px 18px", fontSize: "var(--fs-caption)", color: C.textFaint, fontFamily: "var(--font-serif)", fontWeight: 400, width: 40 }}>
                        {index + 1}
                      </td>

                      {/* Book */}
                      <td data-label="Book" data-primary style={{ padding: "14px 18px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <div style={{ width: 36, height: 50, borderRadius: 6, overflow: "hidden", flexShrink: 0, border: `1px solid ${C.border}`, boxShadow: "2px 2px 8px rgba(0,0,0,0.1)" }}>
                            {book.coverImage?.url ? (
                              <img
                                src={book.coverImage.url}
                                alt={book.title}
                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                onError={(e) => { e.target.style.display = "none"; e.target.parentNode.style.background = C.dark; }}
                              />
                            ) : (
                              <div style={{ width: "100%", height: "100%", background: C.dark, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <BookOpen size={12} color="#fff" />
                              </div>
                            )}
                          </div>
                          <p style={{ fontSize: "var(--fs-small)", fontWeight: 600, color: C.textPrimary, margin: 0, fontFamily: "var(--font-serif)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 160 }}>
                            {book.title}
                          </p>
                        </div>
                      </td>

                      {/* Author */}
                      <td data-label="Author" style={{ padding: "14px 18px", fontSize: "var(--fs-caption)", color: C.textMuted, whiteSpace: "nowrap" }}>
                        {book.author}
                      </td>

                      {/* Category */}
                      <td data-label="Category" style={{ padding: "14px 18px" }}>
                        <span style={{
                          display: "inline-block",
                          padding: "4px 10px",
                          background: C.bgDeep,
                          border: `1px solid ${C.border}`,
                          borderRadius: "var(--radius-sm)",
                          fontSize: "var(--fs-label)",
                          fontWeight: 600,
                          letterSpacing: "var(--tracking-label)",
                          textTransform: "uppercase",
                          color: C.textMuted,
                          whiteSpace: "nowrap",
                        }}>
                          {book.category}
                        </span>
                      </td>

                      {/* Price */}
                      <td data-label="Price" style={{ padding: "14px 18px" }}>
                        <span style={{ fontSize: "var(--fs-small)", fontWeight: 600, color: C.textPrimary, fontFamily: "var(--font-serif)" }}>
                          ₹{book.price}
                        </span>
                      </td>

                      {/* Qty */}
                      <td data-label="Qty" style={{ padding: "14px 18px" }}>
                        <span style={{
                          fontSize: "var(--fs-body)",
                          fontWeight: 500,
                          color: book.quantity === 0 ? C.dangerBright : book.quantity <= 3 ? C.orange : C.textPrimary,
                          fontFamily: "var(--font-serif)",
                        }}>
                          {book.quantity}
                        </span>
                      </td>

                      {/* Status */}
                      <td data-label="Status" style={{ padding: "14px 18px" }}>
                        {book.quantity > 0 ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", background: C.successTint, color: C.success, border: `1px solid ${C.successLine}`, borderRadius: "var(--radius-sm)", fontSize: "var(--fs-label)", fontWeight: 600, letterSpacing: "var(--tracking-label)", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                            <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.green, display: "inline-block", animation: "pulse 2s infinite" }} />
                            Available
                          </span>
                        ) : (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", background: C.dangerTint, color: C.red, border: `1px solid ${C.dangerLine}`, borderRadius: "var(--radius-sm)", fontSize: "var(--fs-label)", fontWeight: 600, letterSpacing: "var(--tracking-label)", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                            <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.dangerBright, display: "inline-block" }} />
                            Out of Stock
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td data-label="Actions" data-actions style={{ padding: "14px 18px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "flex-end" }}>
                          {/* View */}
                          <button
                            type="button"
                            onClick={() => openReadBookPopup(book._id)}
                            title="View details"
                            aria-label={`View details of ${book.title}`}
                            className="btn btn-outline btn-icon btn-sm"
                          >
                            <Eye size={14} aria-hidden="true" />
                          </button>

                          {/* Borrow */}
                          <button
                            type="button"
                            onClick={() => openRecordBookPopup(book._id)}
                            disabled={book.quantity === 0}
                            title={book.quantity === 0 ? "Out of stock" : "Borrow book"}
                            aria-label={book.quantity === 0 ? `${book.title} is out of stock` : `Borrow ${book.title}`}
                            className="btn btn-primary btn-icon btn-sm"
                          >
                            <BookOpen size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          {searchedBooks.length > 0 && (
            <div style={{ padding: "10px 18px", borderTop: `1px solid ${C.border}`, background: C.bgDeep, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <p style={{ fontSize: "var(--fs-caption)", color: C.textMuted, margin: 0, fontWeight: 400 }}>
                Showing <span style={{ color: C.textPrimary, fontWeight: 600 }}>{searchedBooks.length}</span> of{" "}
                <span style={{ color: C.textPrimary, fontWeight: 600 }}>{books.length}</span> books
              </p>
              {searchedKeyword && (
                <Button variant="ghost" size="sm" onClick={() => setSearchedKeyword("")}>
                  Clear search
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {addBookPopup && <AddBookPopup />}
      {recordBookPopup && <RecordBookPopup bookId={borrowBookId} />}
      {readBookPopup && <ReadBookPopup book={readBook} />}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </>
  );
};

export default BookManagement;