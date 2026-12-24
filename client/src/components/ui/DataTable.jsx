import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button.jsx";
import { EmptyState, LoadingSkeleton } from "./FeedbackStates.jsx";

export function Pagination({ page = 1, pageSize = 10, total = 0, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", paddingTop: 12, fontSize: 13, color: "var(--text-muted)" }}>
      <span>
        Showing {start}–{end} of {total}
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <Button size="sm" disabled={page <= 1} onClick={() => onPageChange?.(page - 1)} icon={<ChevronLeft size={14} />}>
          Previous
        </Button>
        <span style={{ padding: "0 8px", fontWeight: 600, color: "var(--text-primary)" }}>
          Page {page} of {totalPages}
        </span>
        <Button size="sm" disabled={page >= totalPages} onClick={() => onPageChange?.(page + 1)}>
          Next <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  );
}

export function DataTable({
  columns = [],
  rows = [],
  rowKey = (r) => r.id,
  onRowClick,
  loading = false,
  emptyTitle = "No records found",
  emptyDescription = "",
  emptyAction = null,
}) {
  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }
  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <div style={{ width: "100%", overflowX: "auto", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", background: "#fff" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  textAlign: col.align || "left",
                  padding: "11px 14px",
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  color: "var(--heading)",
                  background: "var(--table-header)",
                  borderBottom: "1px solid var(--border)",
                  whiteSpace: "nowrap",
                }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              style={{ cursor: onRowClick ? "pointer" : "default" }}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  style={{
                    textAlign: col.align || "left",
                    padding: "12px 14px",
                    borderBottom: "1px solid var(--border)",
                    verticalAlign: "middle",
                  }}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
