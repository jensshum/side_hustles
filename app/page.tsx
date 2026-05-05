"use client";

import { useState, useEffect } from "react";

const FREE_LIMIT = 3;
const USAGE_KEY = "fme_uses";
const SUBSCRIBED_KEY = "fme_subscribed";

interface DebugResult {
  fix: string;
  explanation: string;
  solution: string;
}

const LANGUAGES = ["Auto-detect", "JavaScript", "TypeScript", "Python", "Go", "Rust", "Java", "C#", "C++", "Ruby", "PHP"];

export default function Home() {
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("Auto-detect");
  const [result, setResult] = useState<DebugResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [usesLeft, setUsesLeft] = useState(FREE_LIMIT);
  const [subscribed, setSubscribed] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const uses = parseInt(localStorage.getItem(USAGE_KEY) || "0");
    setUsesLeft(Math.max(0, FREE_LIMIT - uses));
    const sub = localStorage.getItem(SUBSCRIBED_KEY) === "true";
    setSubscribed(sub);

    // Handle return from Stripe
    if (window.location.search.includes("subscribed=true")) {
      localStorage.setItem(SUBSCRIBED_KEY, "true");
      setSubscribed(true);
      window.history.replaceState({}, "", "/");
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!error.trim()) return;

    const uses = parseInt(localStorage.getItem(USAGE_KEY) || "0");
    if (!subscribed && uses >= FREE_LIMIT) {
      setShowPaywall(true);
      return;
    }

    setLoading(true);
    setResult(null);
    setApiError("");

    try {
      const res = await fetch("/api/debug", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error,
          code,
          language: language === "Auto-detect" ? "" : language,
        }),
      });

      if (!res.ok) throw new Error("Request failed");
      const data = await res.json();

      if (!subscribed) {
        const newUses = uses + 1;
        localStorage.setItem(USAGE_KEY, String(newUses));
        setUsesLeft(Math.max(0, FREE_LIMIT - newUses));
      }

      setResult(data);
    } catch {
      setApiError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpgrade() {
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin: window.location.origin }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "No checkout URL");
      window.location.href = data.url;
    } catch (err) {
      console.error(err);
      alert("Couldn't start checkout. Check that STRIPE_SECRET_KEY and STRIPE_PRICE_ID are set in .env.local");
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="min-h-screen bg-zinc-950 font-[family-name:var(--font-mono)]">
      {/* Header */}
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-red-500 text-xl">⚠</span>
          <span className="font-bold text-zinc-100 tracking-tight">fix-my-error</span>
          <span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded">AI Debugger</span>
        </div>
        <div className="flex items-center gap-4">
          {!subscribed && (
            <span className="text-xs text-zinc-400">
              {usesLeft} free fix{usesLeft !== 1 ? "es" : ""} left
            </span>
          )}
          {subscribed ? (
            <span className="text-xs text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded">Pro</span>
          ) : (
            <button
              onClick={handleUpgrade}
              className="text-xs bg-zinc-100 text-zinc-900 px-3 py-1.5 rounded hover:bg-white transition-colors font-medium"
            >
              $9/mo — Unlimited
            </button>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        {/* Hero */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-zinc-100 mb-2">
            Paste error. Get fix.
          </h1>
          <p className="text-zinc-400 text-sm">
            No fluff, no "have you tried Stack Overflow?" — just the exact fix for your error.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-zinc-400 uppercase tracking-wider">Error message *</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="text-xs bg-zinc-800 border border-zinc-700 text-zinc-300 rounded px-2 py-1 focus:outline-none focus:border-zinc-500"
              >
                {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
            <textarea
              value={error}
              onChange={(e) => setError(e.target.value)}
              placeholder="TypeError: Cannot read properties of undefined (reading 'map')&#10;    at App.render (App.tsx:42:23)"
              rows={5}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-4 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 resize-none"
              required
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400 uppercase tracking-wider block mb-1.5">
              Code snippet <span className="text-zinc-600 normal-case">(optional but helps)</span>
            </label>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="// paste the relevant code here"
              rows={8}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-4 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !error.trim()}
            className="w-full bg-red-500 hover:bg-red-400 disabled:bg-zinc-700 disabled:text-zinc-500 text-white font-bold py-3 rounded-lg transition-colors text-sm"
          >
            {loading ? "Analyzing..." : "Fix My Error →"}
          </button>
        </form>

        {/* Error */}
        {apiError && (
          <div className="mt-4 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg p-3">
            {apiError}
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="mt-8 space-y-4">
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
              <span>✓</span> Fix found
            </div>

            <div className="bg-zinc-900 border border-zinc-700 rounded-lg overflow-hidden">
              <div className="border-b border-zinc-700 px-4 py-2 flex items-center justify-between">
                <span className="text-xs text-zinc-400 uppercase tracking-wider">The Fix</span>
              </div>
              <div className="p-4 text-sm text-zinc-100 leading-relaxed whitespace-pre-wrap">{result.fix}</div>
            </div>

            <div className="bg-zinc-900 border border-zinc-700 rounded-lg overflow-hidden">
              <div className="border-b border-zinc-700 px-4 py-2">
                <span className="text-xs text-zinc-400 uppercase tracking-wider">Why it happened</span>
              </div>
              <div className="p-4 text-sm text-zinc-300 leading-relaxed">{result.explanation}</div>
            </div>

            <div className="bg-zinc-900 border border-zinc-700 rounded-lg overflow-hidden">
              <div className="border-b border-zinc-700 px-4 py-2 flex items-center justify-between">
                <span className="text-xs text-zinc-400 uppercase tracking-wider">Working solution</span>
                <button
                  onClick={() => copyToClipboard(result.solution)}
                  className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
              <div className="p-4 text-sm text-emerald-300 leading-relaxed whitespace-pre-wrap font-[family-name:var(--font-mono)]">
                {result.solution}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Paywall modal */}
      {showPaywall && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-xl max-w-sm w-full p-6">
            <div className="text-2xl mb-3">🔒</div>
            <h2 className="text-lg font-bold text-zinc-100 mb-1">You&apos;re out of free fixes</h2>
            <p className="text-sm text-zinc-400 mb-6">
              You&apos;ve used all 3 free fixes. Get unlimited fixes for $9/month — less than a coffee.
            </p>
            <div className="space-y-3">
              <button
                onClick={handleUpgrade}
                className="w-full bg-red-500 hover:bg-red-400 text-white font-bold py-3 rounded-lg transition-colors text-sm"
              >
                Unlock unlimited — $9/mo
              </button>
              <button
                onClick={() => setShowPaywall(false)}
                className="w-full text-zinc-500 hover:text-zinc-300 text-sm py-2 transition-colors"
              >
                Maybe later
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
