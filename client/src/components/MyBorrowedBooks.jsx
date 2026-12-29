import React, { useState, useEffect } from "react";
import { BookA, Eye, BookOpen, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchMyBorrows } from "../store/slices/borrowSlice";
import { toggleReadBookPopup } from "../store/slices/popUpSlice";
import ReadBookPopup from "../popups/ReadBookPopup";

import PageHeader from "./ui/PageHeader";

import { C } from "../constants/theme";
import StatChips from "./ui/StatChips";
import Tabs from "./ui/Tabs";
import EmptyState from "./ui/EmptyState";
const MyBorrowedBooks = () => {
  const dispatch = useDispatch();
  const { myBorrows = [] } = useSelector((state) => state.borrow || {});
  const { readBookPopup } = useSelector((state) => state.popups || {});
  const [filter, setFilter] = useState("active");
  const [readBook, setReadBook] = useState({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    dispatch(fetchMyBorrows());
    setTimeout(() => setMounted(true), 60);
  }, [dispatch]);

  const openReadBookPopup = (record) => {
    setReadBook(record.book || {});
    dispatch(toggleReadBookPopup());
  };

  const formatDate = (ts) => {
    if (!ts) return "—";
    const d = new Date(ts);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const isOverdue = (record) =>
    !record.returned && new Date(record.dueDate) < new Date();

  const returnedBooks = myBorrows.filter((r) => r.returned === true);
  const activeBooks = myBorrows.filter((r) => r.returned === false);
  const overdueBooks = activeBooks.filter((r) => isOverdue(r));
  const booksToDisplay = filter === "returned" ? returnedBooks : activeBooks;

  const tabs = [
    { key: "active", label: "Active", count: activeBooks.length },
    { key: "returned", label: "Returned", count: returnedBooks.length },
  ];

  return (
    <>
      <div className="page min-h-full bg-cream">
        {/* ── Page header ── */}
        <PageHeader eyebrow="Student" title="My Borrowed Books" subtitle="Track your current and past borrowing activity" />

        {/* ── Stat chips + tabs row ── */}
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
              { label: "Total", value: myBorrows.length, color: C.textPrimary, bg: C.bgCard },
              { label: "Active", value: activeBooks.length, color: C.orangeText, bg: C.brandTint, border: "rgba(249,115,22,0.2)" },
              { label: "Returned", value: returnedBooks.length, color: C.success, bg: C.successTint, border: C.successLine },
              ...(overdueBooks.length > 0
                ? [{ label: "Overdue", value: overdueBooks.length, color: C.red, bg: C.dangerTint, border: C.dangerLine }]
                : []),
            ]} />
          </div>

          {/* Toggle tabs */}
          <Tabs variant="segmented" label="Borrow status" value={filter} onChange={setFilter} items={tabs} />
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
                  {["#", "Book", "Borrowed On", "Due Date", "Status", "View"].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 18px",
                        textAlign: "left",
                        fontSize: "var(--fs-label)",
                        fontWeight: 600,
                        letterSpacing: "var(--tracking-eyebrow)",
                        textTransform: "uppercase",
                        color: C.textFaint,
                        fontFamily: "var(--font-sans)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {booksToDisplay.length > 0 ? (
                  booksToDisplay.map((record, index) => {
                    const overdue = isOverdue(record);
                    return (
                      <tr
                        key={record._id}
                        style={{
                          borderBottom: `1px solid ${C.border}`,
                          transition: "background 0.15s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = C.bgDeep)}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                      >
                        {/* # */}
                        <td data-label="#" data-hide-sm
                          style={{
                            padding: "14px 18px",
                            fontSize: "var(--fs-caption)",
                            color: C.textFaint,
                            fontFamily: "var(--font-serif)",
                            fontWeight: 400,
                            width: 40,
                          }}
                        >
                          {index + 1}
                        </td>

                        {/* Book */}
                        <td data-label="Book" data-primary style={{ padding: "14px 18px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div
                              style={{
                                width: 36,
                                height: 50,
                                borderRadius: 6,
                                overflow: "hidden",
                                flexShrink: 0,
                                border: `1px solid ${C.border}`,
                                boxShadow: "2px 2px 8px rgba(0,0,0,0.1)",
                              }}
                            >
                              {record.book?.coverImage?.url ? (
                                <img
                                  src={record.book.coverImage.url}
                                  alt="cover"
                                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                  onError={(e) => {
                                    e.target.style.display = "none";
                                    e.target.parentNode.style.background = C.dark;
                                  }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    background: C.dark,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  <BookOpen size={12} color="#fff" />
                                </div>
                              )}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <p
                                style={{
                                  fontSize: "var(--fs-small)",
                                  fontWeight: 600,
                                  color: C.textPrimary,
                                  margin: 0,
                                  fontFamily: "var(--font-serif)",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  maxWidth: 200,
                                }}
                              >
                                {record.book?.title || "Unknown Title"}
                              </p>
                              <p
                                style={{
                                  fontSize: "var(--fs-caption)",
                                  color: C.textMuted,
                                  margin: "3px 0 0",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  maxWidth: 200,
                                }}
                              >
                                {record.book?.author || "Unknown Author"}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Borrowed On */}
                        <td data-label="Borrowed on" style={{ padding: "14px 18px", fontSize: "var(--fs-caption)", color: C.textMuted, whiteSpace: "nowrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <Clock size={10} color={C.textFaint} />
                            {formatDate(record.borrowDate || record.createdAt)}
                          </div>
                        </td>

                        {/* Due Date */}
                        <td data-label="Due date" style={{ padding: "14px 18px", whiteSpace: "nowrap" }}>
                          <span
                            style={{
                              fontSize: "var(--fs-caption)",
                              fontWeight: 600,
                              color: overdue ? C.dangerBright : C.textMuted,
                            }}
                          >
                            {overdue && (
                              <AlertCircle
                                size={10}
                                color={C.dangerBright}
                                style={{ display: "inline", marginRight: 4, verticalAlign: "middle" }}
                              />
                            )}
                            {formatDate(record.dueDate)}
                          </span>
                        </td>

                        {/* Status */}
                        <td data-label="Status" style={{ padding: "14px 18px" }}>
                          {record.returned ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                padding: "4px 10px",
                                background: C.successTint,
                                color: C.success,
                                border: `1px solid ${C.successLine}`,
                                borderRadius: "var(--radius-sm)",
                                fontSize: "var(--fs-label)",
                                fontWeight: 600,
                                letterSpacing: "var(--tracking-label)",
                                textTransform: "uppercase",
                                whiteSpace: "nowrap",
                              }}
                            >
                              <span
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: "50%",
                                  background: C.green,
                                  display: "inline-block",
                                }}
                              />
                              Returned
                            </span>
                          ) : overdue ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                padding: "4px 10px",
                                background: C.dangerTint,
                                color: C.red,
                                border: `1px solid ${C.dangerLine}`,
                                borderRadius: "var(--radius-sm)",
                                fontSize: "var(--fs-label)",
                                fontWeight: 600,
                                letterSpacing: "var(--tracking-label)",
                                textTransform: "uppercase",
                                whiteSpace: "nowrap",
                              }}
                            >
                              <span
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: "50%",
                                  background: C.dangerBright,
                                  display: "inline-block",
                                  animation: "pulse 1.5s infinite",
                                }}
                              />
                              Overdue
                            </span>
                          ) : (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                padding: "4px 10px",
                                background: C.brandTint,
                                color: C.orangeText,
                                border: `1px solid rgba(249,115,22,0.2)`,
                                borderRadius: "var(--radius-sm)",
                                fontSize: "var(--fs-label)",
                                fontWeight: 600,
                                letterSpacing: "var(--tracking-label)",
                                textTransform: "uppercase",
                                whiteSpace: "nowrap",
                              }}
                            >
                              <span
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: "50%",
                                  background: C.orange,
                                  display: "inline-block",
                                  animation: "pulse 2s infinite",
                                }}
                              />
                              In Use
                            </span>
                          )}
                        </td>

                        {/* View */}
                        <td data-label="View" data-actions style={{ padding: "14px 18px" }}>
                          <button
                            type="button"
                            onClick={() => openReadBookPopup(record)}
                            title="View details"
                            aria-label={`View details of ${record.book?.title || "this book"}`}
                            className="btn btn-outline btn-icon btn-sm"
                          >
                            <Eye size={14} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={BookA}
                        title={`No ${filter === "active" ? "active" : "returned"} books`}
                        description={filter === "active" ? "Books you borrow will be listed here." : "Books you have returned will be listed here."}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          {booksToDisplay.length > 0 && (
            <div
              style={{
                padding: "10px 18px",
                borderTop: `1px solid ${C.border}`,
                background: C.bgDeep,
              }}
            >
              <p style={{ fontSize: "var(--fs-caption)", color: C.textMuted, margin: 0, fontWeight: 400 }}>
                Showing{" "}
                <span style={{ color: C.textPrimary, fontWeight: 600 }}>{booksToDisplay.length}</span>{" "}
                {filter === "returned" ? "returned" : "active"}{" "}
                {booksToDisplay.length === 1 ? "book" : "books"}
              </p>
            </div>
          )}
        </div>
      </div>

      {readBookPopup && <ReadBookPopup book={readBook} />}

      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </>
  );
};

export default MyBorrowedBooks;