"use client";

import { useEffect, useMemo, useState } from "react";

type LabelScores = Record<string, number>;

type ModerationResult = {
  action: string;
  overall_score: number;
  label_scores: LabelScores;
  model_used: string;
  language: string;
  policy_message: string;
  explanation: string;
  request_human_review: boolean;
};

type ModerateResponse = {
  results: ModerationResult[];
};

type Mode = "single" | "batch";

type HealthState = "checking" | "ok" | "down";

const SAMPLE_SAFE = "Please stop spamming the chat.";
const SAMPLE_BORDERLINE = "This message might be inappropriate; please rephrase it politely.";
const SAMPLE_STRONG = "I totally disagree with you, but let's keep it respectful.";

const actionClassMap: Record<string, string> = {
  ALLOW: "badge badge-allow",
  WARN: "badge badge-warn",
  BLOCK: "badge badge-block",
  REVIEW: "badge badge-review"
};

function normalizeBaseUrl(url?: string) {
  if (!url) return "";
  return url.replace(/\/+$/, "");
}

function prettyLabel(label: string) {
  return label.replace(/_/g, " ");
}

function toPercent(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

export function ModerationApp() {
  const [mode, setMode] = useState<Mode>("single");
  const [singleText, setSingleText] = useState("");
  const [batchText, setBatchText] = useState([SAMPLE_SAFE, SAMPLE_BORDERLINE].join("\n"));
  const [health, setHealth] = useState<HealthState>("checking");
  const [results, setResults] = useState<ModerationResult[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const baseUrl = useMemo(
    () => normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL),
    []
  );

  useEffect(() => {
    let cancelled = false;
    async function checkHealth() {
      if (!baseUrl) {
        setHealth("down");
        return;
      }
      try {
        const res = await fetch(`${baseUrl}/health`, { cache: "no-store" });
        if (!cancelled) {
          setHealth(res.ok ? "ok" : "down");
        }
      } catch {
        if (!cancelled) {
          setHealth("down");
        }
      }
    }
    checkHealth();
    return () => {
      cancelled = true;
    };
  }, [baseUrl]);

  async function handleSubmit() {
    setError(null);
    setIsSubmitting(true);
    setCopied(false);

    const singleValue = singleText.trim();
    const batchValues = batchText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if ((mode === "single" && !singleValue) || (mode === "batch" && batchValues.length === 0)) {
      setError("Bạn chưa nhập nội dung để kiểm duyệt.");
      setIsSubmitting(false);
      return;
    }

    const payload = mode === "single" ? { text: singleValue } : { texts: batchValues };

    if (!baseUrl) {
      setError("Thiếu NEXT_PUBLIC_API_BASE_URL. Hãy cấu hình URL backend trước khi deploy.");
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await fetch(`${baseUrl}/v1/moderate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }

      const data = (await res.json()) as ModerateResponse;
      setResults(data.results ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra khi gọi API.");
      setResults([]);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function copyResults() {
    try {
      await navigator.clipboard.writeText(JSON.stringify({ results }, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function fillSample(value: string) {
    if (mode === "single") {
      setSingleText(value);
    } else {
      setBatchText(value);
    }
  }

  return (
    <main className="shell">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">Project 16 · Detoxify!</div>
          <h1>Toxicity Moderation Agent</h1>
          <p>
            Giao diện deploy cho hệ thống <strong>Hate Speech &amp; Toxicity Detection</strong>.
            Frontend này tương thích trực tiếp với backend FastAPI hiện tại của repo,
            dùng đúng <code>GET /health</code> và <code>POST /v1/moderate</code>.
          </p>
          <div className="hero-actions">
            <button className="primary" onClick={() => fillSample(SAMPLE_SAFE)}>
              Dùng mẫu an toàn
            </button>
            <button className="secondary" onClick={() => fillSample(SAMPLE_BORDERLINE)}>
              Dùng mẫu borderline
            </button>
          </div>
        </div>

        <div className="hero-panel">
          <div className="panel-row">
            <span className="panel-label">Backend</span>
            <span className={`status-chip status-${health}`}>
              {health === "checking" ? "Checking..." : health === "ok" ? "Healthy" : "Unavailable"}
            </span>
          </div>
          <div className="panel-row stack">
            <span className="panel-label">API base URL</span>
            <code className="inline-code">{baseUrl || "(chưa cấu hình)"}</code>
          </div>
          <div className="panel-row stack">
            <span className="panel-label">Khuyến nghị deploy</span>
            <span className="muted">Backend: Hugging Face Docker Space · Frontend: Vercel</span>
          </div>
        </div>
      </section>

      <section className="grid">
        <article className="card card-large">
          <div className="card-header">
            <div>
              <h2>Moderation Console</h2>
              <p>Chọn single hoặc batch, nhập nội dung, gọi API và xem quyết định moderation theo schema của repo.</p>
            </div>
          </div>

          <div className="mode-tabs">
            <button className={mode === "single" ? "tab active" : "tab"} onClick={() => setMode("single")}>
              Single text
            </button>
            <button className={mode === "batch" ? "tab active" : "tab"} onClick={() => setMode("batch")}>
              Batch mode
            </button>
          </div>

          {mode === "single" ? (
            <textarea
              className="text-input"
              placeholder="Nhập một câu để kiểm duyệt..."
              value={singleText}
              onChange={(e) => setSingleText(e.target.value)}
              rows={8}
            />
          ) : (
            <textarea
              className="text-input"
              placeholder="Mỗi dòng là một câu..."
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              rows={8}
            />
          )}

          <div className="toolbar">
            <div className="toolbar-group">
              <button className="primary" onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? "Đang gọi API..." : "Moderate now"}
              </button>
              <button className="secondary" onClick={() => setResults([])}>
                Xóa kết quả
              </button>
            </div>
            <div className="toolbar-group wrap">
              <button className="ghost" onClick={() => fillSample(SAMPLE_SAFE)}>
                Safe sample
              </button>
              <button className="ghost" onClick={() => fillSample(SAMPLE_BORDERLINE)}>
                Borderline sample
              </button>
              <button className="ghost" onClick={() => fillSample(SAMPLE_STRONG)}>
                Respectful sample
              </button>
            </div>
          </div>

          {error ? <div className="alert alert-error">{error}</div> : null}
          {!error && results.length > 0 ? (
            <div className="alert alert-ok">API trả về {results.length} kết quả moderation.</div>
          ) : null}
        </article>

        <aside className="card">
          <h2>Deploy notes</h2>
          <ul className="feature-list">
            <li>UI này không thay đổi backend schema.</li>
            <li>Dùng được cho cả deploy local, HF Space, hoặc server riêng.</li>
            <li>Nên set <code>NEXT_PUBLIC_API_BASE_URL</code> trong Vercel.</li>
            <li>Nên để backend chạy bằng <code>configs/infer_final.yaml</code>.</li>
          </ul>
          <div className="mini-code">
            <pre>{`NEXT_PUBLIC_API_BASE_URL=https://your-backend-url.example.com`}</pre>
          </div>
        </aside>
      </section>

      <section className="results-section">
        <div className="section-header">
          <div>
            <h2>Kết quả moderation</h2>
            <p>Hiển thị action, overall score, label scores, explanation, policy message và flag human review.</p>
          </div>
          <button className="secondary" onClick={copyResults} disabled={results.length === 0}>
            {copied ? "Đã copy JSON" : "Copy JSON"}
          </button>
        </div>

        {results.length === 0 ? (
          <div className="empty-state">
            <h3>Chưa có kết quả</h3>
            <p>Hãy nhập nội dung rồi bấm <strong>Moderate now</strong>.</p>
          </div>
        ) : (
          <div className="result-list">
            {results.map((result, index) => (
              <article className="card result-card" key={`${result.model_used}-${index}`}>
                <div className="result-top">
                  <div>
                    <div className="result-index">Result #{index + 1}</div>
                    <h3>{result.language.toUpperCase()} · {result.model_used}</h3>
                  </div>
                  <span className={actionClassMap[result.action] ?? "badge"}>{result.action}</span>
                </div>

                <div className="metrics-grid">
                  <div className="metric-box">
                    <span className="metric-label">Overall score</span>
                    <strong>{toPercent(result.overall_score)}</strong>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Human review</span>
                    <strong>{result.request_human_review ? "Yes" : "No"}</strong>
                  </div>
                </div>

                <div className="copy-block">
                  <div>
                    <div className="copy-label">Policy message</div>
                    <p>{result.policy_message}</p>
                  </div>
                  <div>
                    <div className="copy-label">Explanation</div>
                    <p>{result.explanation}</p>
                  </div>
                </div>

                <div className="scores">
                  {Object.entries(result.label_scores)
                    .sort((a, b) => b[1] - a[1])
                    .map(([label, value]) => (
                      <div className="score-row" key={label}>
                        <div className="score-meta">
                          <span>{prettyLabel(label)}</span>
                          <span>{toPercent(value)}</span>
                        </div>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${Math.min(value * 100, 100)}%` }} />
                        </div>
                      </div>
                    ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
