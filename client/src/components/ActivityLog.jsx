// Admin: every action and page view, newest first
import React, { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { RefreshCw, ScrollText } from "lucide-react";
import { fetchActivity } from "../api/activity";
import { errorMessage } from "../api/library";
import useDebouncedValue from "../hooks/useDebouncedValue";
import { Pagination } from "./ProfileRequests";

import PageHeader from "./ui/PageHeader";
import SearchBox from "./ui/SearchBox";
import EmptyState from "./ui/EmptyState";
import Field from "./ui/Field";
import Button from "./ui/Button";

const HEADINGS = ["Time", "Action", "Description", "User"];
const NO_FILTERS = { type: "", from: "", to: "" };

const badge = (type) => {
  if (type.endsWith("_FAILED") || type === "NAV_404") return "bg-red-50 border-red-200 text-red-700";
  if (type.startsWith("VIEW_")) return "bg-cream-deep border-line text-ink-soft";
  return "bg-green-50 border-green-200 text-green-700";
};

const ActivityLog = () => {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [query, setQuery] = useState("");
  const search = useDebouncedValue(query).trim();
  const [searched, setSearched] = useState(search);
  const [page, setPage] = useState(1);
  if (search !== searched) {
    setSearched(search);
    setPage(1); // a new search starts at its first page
  }
  const [limit, setLimit] = useState(25);
  const [result, setResult] = useState(null);
  const latest = useRef(0);

  const load = useCallback(() => {
    const call = ++latest.current; // a slow answer to an earlier question is ignored
    return fetchActivity({ ...filters, search, page, limit })
      .then((data) => {
        if (call === latest.current) setResult(data);
      })
      .catch((e) => toast.error(errorMessage(e, "Could not load the activity log"), { id: "activity" }));
  }, [filters, search, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const filter = (name) => (e) => {
    setFilters((current) => ({ ...current, [name]: e.target.value }));
    setPage(1);
  };
  const filtered = Boolean(search || filters.type || filters.from || filters.to);

  return (
    <div className="page min-h-full bg-cream">
      <PageHeader
        title="Activity Log"
        subtitle="Who did what, and when (India time)"
        actions={<Button variant="outline" icon={RefreshCw} onClick={load}>Refresh</Button>}
      />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <SearchBox value={query} onChange={setQuery} placeholder="Search words, name or email…" label="Search the activity log" className="w-full max-w-sm" />
        <Field as="select" label="Action" value={filters.type} onChange={filter("type")} className="w-full sm:w-60">
          <option value="">All actions</option>
          <option value="failed">All failed tries</option>
          {result?.types.map((type) => <option key={type} value={type}>{type}</option>)}
        </Field>
        <Field label="From" type="date" value={filters.from} onChange={filter("from")} className="w-full sm:w-44" />
        <Field label="To" type="date" value={filters.to} onChange={filter("to")} className="w-full sm:w-44" />
      </div>

      {!result?.logs.length ? (
        <div className="card border-dashed">
          {!result ? (
            <p role="status" className="m-0 py-16 text-center text-sm text-ink-soft">Loading…</p>
          ) : (
            <EmptyState
              icon={ScrollText}
              title={filtered ? "Nothing matches" : "Nothing logged yet"}
              description={filtered ? "Try other words, another action or other dates." : "Actions appear here as people use the library."}
            />
          )}
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <table className="rtable-cards w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-line bg-cream-deep">
                  {HEADINGS.map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.logs.map((log) => (
                  <tr key={log.id} className="border-b border-line align-top last:border-b-0">
                    <td data-label="Time" className="whitespace-nowrap px-4 py-3 text-ink-soft">{log.timestamp}</td>
                    <td data-label="Action" className="px-4 py-3">
                      <span className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-semibold [overflow-wrap:anywhere] ${badge(log.actionType)}`}>{log.actionType}</span>
                    </td>
                    <td data-label="Description" className="px-4 py-3 text-ink [overflow-wrap:anywhere]">{log.description}</td>
                    <td data-label="User" className="px-4 py-3 text-ink [overflow-wrap:anywhere]">
                      {log.user ? log.user.name : log.userId ? `User #${log.userId}` : "Visitor"}
                      {log.user && <span className="block text-[12px] text-ink-soft">{log.user.email}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={result.page}
            limit={limit}
            total={result.total}
            onPage={setPage}
            onLimit={(size) => {
              setLimit(size);
              setPage(1);
            }}
          />
        </>
      )}
    </div>
  );
};

export default ActivityLog;
