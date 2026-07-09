import React, { useRef, useState } from "react";
import Papa from "papaparse";

export default function DatasetUpload({ onParsed }) {
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState(null);
  const inputRef = useRef(null);

  function parseFile(file) {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
      complete: (results) => {
        setFileName(file.name);
        onParsed(results.data, file.name);
      },
      error: (err) => {
        console.error("CSV parse error:", err);
      }
    });
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) parseFile(file);
  }

  return (
    <div
      className={"dropzone" + (dragging ? " dragging" : "")}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) parseFile(file);
        }}
      />
      {fileName ? (
        <span className="mono">{fileName} loaded, drop a new file to replace it</span>
      ) : (
        <span>Drop a CSV file here, or click to browse</span>
      )}
    </div>
  );
}
