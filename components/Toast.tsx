"use client";

import { useEffect, useState } from "react";

export type ToastType = "error" | "warning" | "success";

interface ToastProps {
  message: string;
  type?: ToastType;
  duration?: number; // ms before auto-dismiss
  onDismiss: () => void;
}

const ICONS: Record<ToastType, string> = {
  error: "✕",
  warning: "⚠",
  success: "✓",
};

const STYLES: Record<ToastType, string> = {
  error:
    "bg-[#4a1515] border-[#8b2020] text-[#f8d7d7]",
  warning:
    "bg-[#3d2e05] border-[#8b6914] text-[#fdf0c2]",
  success:
    "bg-[#0f2e1a] border-[#2e7d4f] text-[#c8f0d8]",
};

const ICON_STYLES: Record<ToastType, string> = {
  error: "bg-[#8b2020] text-white",
  warning: "bg-[#8b6914] text-white",
  success: "bg-[#2e7d4f] text-white",
};

export default function Toast({
  message,
  type = "error",
  duration = 4000,
  onDismiss,
}: ToastProps) {
  const [visible, setVisible] = useState(false);

  // Animate in on mount
  useEffect(() => {
    const showTimer = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(showTimer);
  }, []);

  // Auto-dismiss
  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300); // wait for exit animation
    }, duration);
    return () => clearTimeout(t);
  }, [duration, onDismiss]);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(onDismiss, 300);
  };

  return (
    <div
      className={`
        fixed top-5 left-1/2 z-[9999]
        flex items-start gap-3
        border rounded-lg shadow-2xl px-4 py-3 max-w-sm w-[calc(100vw-2rem)]
        transition-all duration-300 ease-in-out
        ${STYLES[type]}
        ${visible
          ? "opacity-100 -translate-x-1/2 translate-y-0"
          : "opacity-0 -translate-x-1/2 -translate-y-4 pointer-events-none"
        }
      `}
      role="alert"
      aria-live="assertive"
    >
      {/* Icon */}
      <div
        className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 ${ICON_STYLES[type]}`}
      >
        {ICONS[type]}
      </div>

      {/* Message */}
      <p className="flex-1 text-sm font-medium leading-snug">{message}</p>

      {/* Close button */}
      <button
        onClick={handleDismiss}
        className="flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity text-sm font-bold mt-0.5"
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  );
}
