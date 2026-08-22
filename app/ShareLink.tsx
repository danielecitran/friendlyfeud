"use client";

import { useState } from "react";

/** Join link without name/team — recipients pick those themselves. */
export function ShareLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const url = `${origin}/room/${code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="border border-neutral-400 bg-white p-3">
      <p className="mb-1 text-sm font-bold">Link zum Mitspielen</p>
      <p className="mb-2 break-all text-sm">{url || `/room/${code}`}</p>
      <button
        type="button"
        onClick={copy}
        className="border border-neutral-700 bg-neutral-200 px-3 py-1 text-sm"
      >
        {copied ? "Kopiert" : "Link kopieren"}
      </button>
    </div>
  );
}
