// REDLAB Legal Terms & Privacy Page per SPEC §15, §17
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, FileText } from "lucide-react";
import { redlabApi } from "../lib/api";

export function LegalPage({ docName: propDocName }) {
  const location = useLocation();
  const docName = propDocName || (location.pathname.includes("privacy") ? "privacy" : "terms");

  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDoc = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await redlabApi.getLegal(docName);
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
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-text transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Scenarios
        </Link>
      </div>

      <div className="bg-surface border border-border rounded-lg p-6 sm:p-8 shadow-sm">
        {loading ? (
          <div className="space-y-3">
            <div className="h-6 w-48 bg-raised animate-pulse rounded" />
            <div className="h-4 w-96 bg-raised animate-pulse rounded" />
            <div className="h-32 bg-raised animate-pulse rounded" />
          </div>
        ) : error ? (
          <div className="p-4 bg-coral/10 border border-coral/30 rounded text-xs text-coral">
            {error}
          </div>
        ) : (
          <article className="space-y-4">
            <div className="border-b border-border pb-4 mb-4">
              <div className="flex items-center gap-2 text-neon text-xs font-mono uppercase mb-1">
                <FileText className="w-3.5 h-3.5" />
                <span>Legal & Acceptable Use &bull; v{doc.version}</span>
              </div>
              <h1 className="text-xl font-bold text-text capitalize">
                {docName === "terms" ? "Acceptable Use Policy & Lab Agreement" : "Privacy Notice"}
              </h1>
            </div>

            <div className="prose prose-invert prose-xs max-w-none text-xs text-text/90 leading-relaxed font-sans space-y-3">
              <ReactMarkdown
                components={{
                  h1: ({ node, ...props }) => <h2 className="text-base font-bold text-text mt-4 mb-2 border-b border-border pb-1" {...props} />,
                  h2: ({ node, ...props }) => <h3 className="text-xs font-bold text-neon mt-3 mb-1" {...props} />,
                  p: ({ node, ...props }) => <p className="mb-2.5 leading-relaxed text-text/80" {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-2.5 space-y-1 text-text/80" {...props} />,
                  code: ({ node, ...props }) => <code className="bg-raised font-mono px-1 py-0.5 rounded text-neon text-[11px]" {...props} />,
                  blockquote: ({ node, ...props }) => (
                    <blockquote className="border-l-2 border-neon pl-3 italic text-muted my-2 bg-raised/30 py-1" {...props} />
                  ),
                }}
              >
                {doc.markdown}
              </ReactMarkdown>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
