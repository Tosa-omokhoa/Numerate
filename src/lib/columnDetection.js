// Classifies each column of a parsed CSV as numeric, date, boolean,
// categorical, or identifier, and flags null rate and rough outliers.
// This runs entirely client-side before any data is sent to the API,
// so the analysis prompt receives a typed schema, not just raw strings.

const DATE_PATTERNS = [
  /^\d{4}-\d{2}-\d{2}/, // ISO
  /^\d{1,2}\/\d{1,2}\/\d{2,4}$/, // 01/31/2024
  /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i
];

function isBlank(v) {
  return v === null || v === undefined || String(v).trim() === "";
}

function looksNumeric(v) {
  if (isBlank(v)) return false;
  return !Number.isNaN(Number(String(v).replace(/,/g, "")));
}

function looksDate(v) {
  if (isBlank(v)) return false;
  const s = String(v).trim();
  if (DATE_PATTERNS.some((p) => p.test(s))) return true;
  const parsed = Date.parse(s);
  return !Number.isNaN(parsed) && s.length >= 6;
}

function looksBoolean(v) {
  if (isBlank(v)) return false;
  const s = String(v).trim().toLowerCase();
  return ["true", "false", "yes", "no", "y", "n"].includes(s);
}

export function detectColumns(rows) {
  if (!rows || rows.length === 0) return [];
  const columns = Object.keys(rows[0]);
  const total = rows.length;

  return columns.map((name) => {
    const values = rows.map((r) => r[name]);
    const nonBlank = values.filter((v) => !isBlank(v));
    const nullRate = total === 0 ? 0 : 1 - nonBlank.length / total;

    const numericCount = nonBlank.filter(looksNumeric).length;
    const dateCount = nonBlank.filter(looksDate).length;
    const boolCount = nonBlank.filter(looksBoolean).length;
    const uniqueCount = new Set(nonBlank.map((v) => String(v))).size;
    const uniqueRatio = nonBlank.length === 0 ? 0 : uniqueCount / nonBlank.length;

    let type = "categorical";
    if (nonBlank.length === 0) {
      type = "empty";
    } else if (boolCount / nonBlank.length > 0.9) {
      type = "boolean";
    } else if (numericCount / nonBlank.length > 0.9) {
      type = "numeric";
    } else if (dateCount / nonBlank.length > 0.9) {
      type = "date";
    } else if (uniqueRatio > 0.95 && nonBlank.length > 10) {
      type = "identifier";
    } else {
      type = "categorical";
    }

    let outlierFlag = false;
    if (type === "numeric") {
      const nums = nonBlank.map((v) => Number(String(v).replace(/,/g, "")));
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const std = Math.sqrt(
        nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length
      );
      outlierFlag = std > 0 && nums.some((n) => Math.abs(n - mean) > 3 * std);
    }

    return {
      name,
      type,
      nullRate: Math.round(nullRate * 100),
      uniqueCount,
      outlierFlag,
      sample: nonBlank.slice(0, 3)
    };
  });
}

// Picks a sensible chart shape given the detected schema, used as a
// fallback before the AI's own chartType suggestion is applied.
export function suggestChartType(columns) {
  const hasDate = columns.some((c) => c.type === "date");
  const numericCols = columns.filter((c) => c.type === "numeric");
  if (hasDate && numericCols.length >= 1) return "line";
  if (numericCols.length >= 2) return "scatter";
  return "bar";
}
