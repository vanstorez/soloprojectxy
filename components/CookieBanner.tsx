"use client";

import { useSyncExternalStore } from "react";

const preferenceKey = "soloxempire-cookie-choice";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("solox-cookie-choice", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("solox-cookie-choice", callback);
  };
}

function getSnapshot() {
  return window.localStorage.getItem(preferenceKey);
}

function getServerSnapshot(): string | null {
  return "pending";
}

export function CookieBanner() {
  const choice = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const visible = choice === null;

  function choose(value: "accepted" | "rejected") {
    window.localStorage.setItem(preferenceKey, value);
    window.dispatchEvent(new Event("solox-cookie-choice"));
  }

  if (!visible) return null;

  return (
    <aside aria-label="Cookie and privacy choices" className="cookie-banner">
      <p>
        Optional analytics are off by default. Choose whether to allow them if
        they are added later.
      </p>
      <div className="cookie-actions">
        <button onClick={() => choose("accepted")} type="button">
          Accept
        </button>
        <button onClick={() => choose("rejected")} type="button">
          Reject
        </button>
      </div>
    </aside>
  );
}
