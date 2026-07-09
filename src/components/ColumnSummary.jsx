import React from "react";

const TYPE_OPTIONS = ["numeric", "date", "boolean", "categorical", "identifier"];

export default function ColumnSummary({ columns, onTypeOverride }) {
  if (!columns || columns.length === 0) return null;

  return (
    <div style={{ marginBottom: 16 }}>
      {columns.map((col) => (
        <div className="col-card" key={col.name}>
          <div>
            <div className="col-name">{col.name}</div>
            <div className="col-meta">
              {col.nullRate > 0 ? `${col.nullRate}% blank` : "no blanks"}
              {col.outlierFlag ? " · outliers detected" : ""}
              {col.type === "identifier" ? " · looks unique per row" : ""}
            </div>
          </div>
          <select
            className="col-type-select"
            value={col.type}
            onChange={(e) => onTypeOverride(col.name, e.target.value)}
          >
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}
