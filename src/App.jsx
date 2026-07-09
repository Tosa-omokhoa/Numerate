import React, { useEffect, useState } from "react";
import DatasetUpload from "./components/DatasetUpload.jsx";
import ColumnSummary from "./components/ColumnSummary.jsx";
import ReportPanel from "./components/ReportPanel.jsx";
import { detectColumns } from "./lib/columnDetection.js";
import { supabase, saveReport, listReports } from "./lib/supabaseClient.js";

const FOCUS_MODES = [
  { id: "trend", label: "Trend Report", instruction: "Emphasize what is changing over time and at what rate. Reference specific periods." },
  { id: "comparison", label: "Comparison Report", instruction: "Emphasize how the categories or groups differ from one another. Name the strongest and weakest." },
  { id: "summary", label: "Executive Summary", instruction: "Give a broad, balanced overview suitable for a reader seeing this data for the first time." }
];

const LOADING_MESSAGES = ["Reading the ledger…", "Cross-checking the entries…", "Drafting the narrative…", "Closing the books…"];

export default function App() {
  const [rows, setRows] = useState(null);
  const [fileName, setFileName] = useState(null);
  const [columns, setColumns] = useState([]);
  const [focusMode, setFocusMode] = useState("trend");
  const [loading, setLoading] = useState(false);
  const [loadingIdx, setLoadingIdx] = useState(0);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => setSession(sess));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session && supabase) {
      listReports(session.user.id).then(setHistory).catch(() => {});
    }
  }, [session]);

  useEffect(() => {
    let interval;
    if (loading) {
      interval = setInterval(() => setLoadingIdx((i) => (i + 1) % LOADING_MESSAGES.length), 1100);
    }
    return () => clearInterval(interval);
  }, [loading]);

  function handleParsed(parsedRows, name) {
    setRows(parsedRows);
    setFileName(name);
    setColumns(detectColumns(parsedRows));
    setResult(null);
    setError(null);
  }

  function overrideType(name, newType) {
    setColumns((cols) => cols.map((c) => (c.name === name ? { ...c, type: newType } : c)));
  }

  async function signIn() {
    if (!supabase || !email) return;
    const { error: err } = await supabase.auth.signInWithOtp({ email });
    if (!err) setMagicLinkSent(true);
  }

  async function analyze() {
    if (!rows) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const focus = FOCUS_MODES.find((f) => f.id === focusMode);
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          datasetName: fileName || "Uploaded dataset",
          focusInstruction: focus.instruction,
          rows
        })
      });
      const parsed = await response.json();
      if (parsed.error) throw new Error(parsed.error);
      setResult(parsed);

      if (session && supabase) {
        saveReport({
          userId: session.user.id,
          datasetName: fileName || "Uploaded dataset",
          focusMode,
          reportJson: parsed
        })
          .then(() => listReports(session.user.id).then(setHistory))
          .catch(() => {});
      }
    } catch (err) {
      setError(err.message || "Something went wrong while reading the data.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <h1 className="wordmark">
        Numer<span>ate</span>
      </h1>
      <div className="tagline">Upload any spreadsheet, get back a plain-language report you can actually act on.</div>

      <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 20 }}>
        <div className="panel">
          <div className="eyebrow">Account</div>
          {!supabase && (
            <div className="col-meta" style={{ marginBottom: 16 }}>
              Supabase isn't configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local to enable accounts and report history.
            </div>
          )}
          {supabase && !session && (
            <div style={{ marginBottom: 18 }}>
              {magicLinkSent ? (
                <div className="col-meta">Check your email for a sign-in link.</div>
              ) : (
                <>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{ width: "100%", marginBottom: 8, padding: 8, background: "var(--ink)", border: "1px solid var(--grid-line)", color: "var(--fg)", borderRadius: 4 }}
                  />
                  <button className="primary-btn" onClick={signIn}>Send sign-in link</button>
                </>
              )}
            </div>
          )}
          {session && (
            <div className="col-meta" style={{ marginBottom: 18 }}>
              Signed in as {session.user.email}
            </div>
          )}

          <div className="eyebrow">Dataset</div>
          <DatasetUpload onParsed={handleParsed} />

          {columns.length > 0 && (
            <>
              <div className="eyebrow" style={{ marginTop: 18 }}>Detected columns</div>
              <ColumnSummary columns={columns} onTypeOverride={overrideType} />
            </>
          )}

          <div className="eyebrow" style={{ marginTop: 18 }}>Focus mode</div>
          <div className="pill-row">
            {FOCUS_MODES.map((f) => (
              <button
                key={f.id}
                className={"pill" + (focusMode === f.id ? " active" : "")}
                onClick={() => setFocusMode(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {rows && (
            <>
              <div className="eyebrow">Preview (first 5 rows)</div>
              <table className="data-table">
                <thead>
                  <tr>{Object.keys(rows[0]).map((c) => <th key={c}>{c}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.slice(0, 5).map((row, i) => (
                    <tr key={i}>
                      {Object.keys(rows[0]).map((c) => <td key={c}>{row[c]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          <button className="primary-btn" onClick={analyze} disabled={!rows || loading}>
            {loading ? "Analyzing…" : "Analyze this dataset"}
          </button>

          {history.length > 0 && (
            <>
              <div className="eyebrow" style={{ marginTop: 18 }}>Report history</div>
              {history.map((h) => (
                <div key={h.id} className="col-meta" style={{ marginBottom: 6 }}>
                  {h.dataset_name} · {h.focus_mode} · {new Date(h.created_at).toLocaleDateString()}
                </div>
              ))}
            </>
          )}
        </div>

        <div className="panel">
          {loading && (
            <div style={{ color: "var(--amber)", fontSize: 13 }}>{LOADING_MESSAGES[loadingIdx]}</div>
          )}
          {error && !loading && <div className="error-box">Numerate couldn't close the books on this one: {error}. Try again.</div>}
          {!rows && !loading && (
            <div className="col-meta">Upload a CSV on the left to get started. Numerate reads the actual rows and writes a fresh narrative each time.</div>
          )}
          {rows && !result && !loading && !error && (
            <div className="col-meta">Confirm the detected columns, pick a focus mode, then run the analysis.</div>
          )}
          <ReportPanel result={result} />
        </div>
      </div>
    </div>
  );
}
