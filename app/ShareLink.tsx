"use client";

import { useState } from "react";

export function ShareLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const url = `${origin}/room/${code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm">
      <p className="mb-2 text-sm font-medium text-ink">Freunde einladen</p>
      <p className="mb-3 break-all text-sm text-muted">{url || `/room/${code}`}</p>
      <button
        type="button"
        onClick={copy}
        className="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-cream transition-opacity hover:opacity-90"
      >
        {copied ? "Link kopiert" : "Link kopieren"}
      </button>
    </div>
  );
}
