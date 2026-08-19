"use client";

import React, { useState, useEffect } from "react";
import { Moon, Sun } from "lucide-react";

interface ThemeToggleProps {
  theme: "light" | "dark";
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed bottom-5 left-5 z-50 group">
      <button
        onClick={onToggle}
        aria-label="Toggle Theme"
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl border ${
          theme === "dark"
            ? "bg-slate-900 border-slate-700 text-amber-300 hover:bg-slate-800 shadow-blue-500/10 hover:shadow-amber-500/20"
            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-slate-900/10 hover:text-blue-600"
        }`}
        title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
      >
        <div className="relative w-5 h-5 flex items-center justify-center">
          <Sun
            className={`w-5 h-5 absolute transition-all duration-300 transform ${
              theme === "dark"
                ? "rotate-0 scale-100 opacity-100"
                : "rotate-90 scale-0 opacity-0"
            }`}
          />
          <Moon
            className={`w-5 h-5 absolute transition-all duration-300 transform ${
              theme === "light"
                ? "rotate-0 scale-100 opacity-100"
                : "-rotate-90 scale-0 opacity-0"
            }`}
          />
        </div>
      </button>

      {/* Hover Tooltip */}
      <div className="absolute left-14 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 px-2.5 py-1 rounded-xl bg-slate-900 text-white text-[11px] font-bold whitespace-nowrap shadow-lg border border-slate-700">
        {theme === "dark" ? "Light Mode" : "Dark Mode"}
      </div>
    </div>
  );
}
