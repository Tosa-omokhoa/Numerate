// Vercel serverless function. Deployed automatically at /api/analyze
// when this project is deployed on Vercel. Keeps ANTHROPIC_API_KEY
// server-side only, it is never sent to the browser.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { datasetName, focusInstruction, rows } = req.body || {};

  if (!datasetName || !focusInstruction || !Array.isArray(rows)) {
    res.status(400).json({ error: "Missing datasetName, focusInstruction, or rows" });
    return;
  }

  const system = `You are Numerate, an AI analyst that turns raw datasets into short, honest, plain-language narrative reports.
You will receive a dataset as JSON rows and a focus instruction. Respond with ONLY a raw JSON object, no markdown fences, no preamble, no commentary, matching exactly this shape:
{
  "headline": "one specific sentence, no fluff, no generic praise",
  "narrative": ["paragraph 1", "paragraph 2", "paragraph 3"],
  "keyStats": [{"label": "short label", "value": "short value, include units"}],
  "chartType": "line" or "bar",
  "chartData": [{"name": "short label", "value": number}],
  "recommendation": "one concrete, specific action grounded in the data"
}
Rules: base every claim only on the data given, never invent numbers, keep the three narrative paragraphs short (under 200 words total combined), include 3 to 5 keyStats, include 5 to 8 chartData points. Return raw JSON only, nothing else.`;

  const user = `Dataset: ${datasetName}
Focus: ${focusInstruction}
Data rows (JSON):
${JSON.stringify(rows).slice(0, 40000)}

Write the report now.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1200,
        system,
        messages: [{ role: "user", content: user }]
      })
    });

    const data = await response.json();
    const textBlock = (data.content || []).find((b) => b.type === "text");
    if (!textBlock) {
      res.status(502).json({ error: "No text returned from model" });
      return;
    }

    const cleaned = textBlock.text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    res.status(200).json(parsed);
  } catch (err) {
    res.status(500).json({ error: err.message || "Analysis failed" });
  }
}
