import React from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

const AXIS_STYLE = { fill: "#8b95a1", fontSize: 11, fontFamily: "IBM Plex Mono" };
const TOOLTIP_STYLE = {
  background: "#182029",
  border: "1px solid #232e38",
  fontFamily: "IBM Plex Mono",
  fontSize: 12
};

export default function ReportPanel({ result }) {
  if (!result) return null;

  return (
    <div>
      <div
        className="serif"
        style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.35, marginBottom: 16 }}
      >
        {result.headline}
      </div>

      {result.narrative.map((p, i) => (
        <p key={i} style={{ fontSize: 14, lineHeight: 1.7, marginBottom: 12 }}>
          {p}
        </p>
      ))}

      <div style={{ margin: "18px 0" }}>
        {result.keyStats.map((s, i) => (
          <div className="stat-line" key={i}>
            <span className="stat-label">{s.label}</span>
            <span className="stat-dots" />
            <span className="stat-value">{s.value}</span>
          </div>
        ))}
      </div>

      <div style={{ margin: "20px 0" }}>
        <ResponsiveContainer width="100%" height={240}>
          {result.chartType === "bar" ? (
            <BarChart data={result.chartData}>
              <CartesianGrid stroke="#232e38" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={AXIS_STYLE} />
              <YAxis tick={AXIS_STYLE} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" fill="#d98e04" radius={[3, 3, 0, 0]} />
            </BarChart>
          ) : (
            <LineChart data={result.chartData}>
              <CartesianGrid stroke="#232e38" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={AXIS_STYLE} />
              <YAxis tick={AXIS_STYLE} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#d98e04"
                strokeWidth={2}
                dot={{ r: 3, fill: "#d98e04" }}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="reco-box">
        <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "#d98e04", marginBottom: 4 }}>
          Recommendation
        </div>
        <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>{result.recommendation}</div>
      </div>
    </div>
  );
}
