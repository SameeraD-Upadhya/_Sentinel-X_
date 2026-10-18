// Legal Documents Renderer per SPEC §13, §14, §17
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Shield, ArrowLeft, RefreshCw, FileText } from "lucide-react";
import { api } from "../lib/api";
import { Skeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";

export default function LegalPage({ docName: propDocName }) {
  const location = useLocation();
  const docName = propDocName || (location.pathname.includes("privacy") ? "privacy" : "terms");

  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDoc = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getLegalDoc(docName);
      setDoc(data);
    } catch (err) {
      setError(err.message || "Failed to load document");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoc();
  }, [docName]);

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      {/* Top Header */}
      <header className="h-14 bg-surface border-b border-border px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-xs text-muted hover:text-text transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Console
          </Link>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-mono font-bold text-xs">
              SX
            </div>
            <span className="font-semibold text-xs tracking-wider uppercase text-text">SENTINEL-X</span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <Link
            to="/terms"
            className={`transition-colors ${docName === "terms" ? "text-accent font-semibold" : "text-muted hover:text-text"}`}
          >
            Terms of Use
          </Link>
          <Link
            to="/privacy"
            className={`transition-colors ${docName === "privacy" ? "text-accent font-semibold" : "text-muted hover:text-text"}`}
          >
            Privacy Notice
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-8">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96" />
            <div className="pt-6 space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={fetchDoc} />
        ) : (
          <article className="bg-surface border border-border rounded-lg p-8 shadow-sm">
            {/* Metadata Header */}
            <div className="border-b border-border pb-6 mb-6">
              <div className="flex items-center gap-2 text-accent text-xs font-mono uppercase mb-2">
                <FileText className="w-4 h-4" />
                <span>Legal Disclosure • v{doc.version}</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-text capitalize">
                {docName === "terms" ? "Terms of Use & Authorized Lab Testing Agreement" : "Privacy Notice & Telemetry Handling Policy"}
              </h1>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 text-xs text-muted font-mono bg-raised/60 p-3 rounded border border-border/50">
                <div>
                  <span className="text-muted block text-[10px] uppercase">Operator:</span>
                  <span className="text-text font-semibold">{doc.operator}</span>
                </div>
                <div>
                  <span className="text-muted block text-[10px] uppercase">Jurisdiction:</span>
                  <span className="text-text font-semibold">{doc.governing_law}</span>
                </div>
                <div>
                  <span className="text-muted block text-[10px] uppercase">Contact:</span>
                  <span className="text-text font-semibold">{doc.contact}</span>
                </div>
              </div>
            </div>

            {/* Markdown Body */}
            <div className="prose prose-invert prose-xs max-w-none space-y-4 text-xs text-text/90 leading-relaxed font-sans">
              <ReactMarkdown
                components={{
                  h1: ({ node, ...props }) => <h2 className="text-lg font-bold text-text mt-6 mb-2 border-b border-border pb-1" {...props} />,
                  h2: ({ node, ...props }) => <h3 className="text-sm font-bold text-text mt-4 mb-2 text-accent" {...props} />,
                  h3: ({ node, ...props }) => <h4 className="text-xs font-semibold text-text mt-3 mb-1" {...props} />,
                  p: ({ node, ...props }) => <p className="mb-3 leading-relaxed text-text/80" {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-3 space-y-1 text-text/80" {...props} />,
                  ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-3 space-y-1 text-text/80" {...props} />,
                  li: ({ node, ...props }) => <li className="leading-relaxed" {...props} />,
                  code: ({ node, ...props }) => <code className="bg-raised font-mono px-1 py-0.5 rounded text-accent text-[11px]" {...props} />,
                  blockquote: ({ node, ...props }) => (
                    <blockquote className="border-l-2 border-accent pl-3 italic text-muted my-3 bg-raised/30 py-1" {...props} />
                  ),
                }}
              >
                {doc.markdown}
              </ReactMarkdown>
            </div>
          </article>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-4 px-6 text-center text-[11px] text-muted bg-surface/50">
        SENTINEL-X Defensive Security Console & Lab Environment • Version 2.0
      </footer>
    </div>
  );
}
