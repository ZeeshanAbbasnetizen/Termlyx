"use client";

import React, { useState, useEffect } from "react";
import { Box, Sparkles, ShieldCheck, Zap } from "lucide-react";

interface TermlyxLoadingScreenProps {
  onComplete?: () => void;
  minDurationMs?: number;
}

export function TermlyxLoadingScreen({ onComplete, minDurationMs = 1800 }: TermlyxLoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const letters = ["T", "E", "R", "M", "L", "Y", "X"];

  const statusMessages = [
    "Initializing Termlyx core architecture...",
    "Connecting multi-tenant PostgreSQL database...",
    "Computing spendMetrics financial run-rates...",
    "Evaluating renewal cancellation windows...",
    "Loading executive dashboard...",
  ];

  useEffect(() => {
    const startTime = Date.now();
    const intervalTime = 25; // 25ms interval
    const totalSteps = minDurationMs / intervalTime;

    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const nextProgress = Math.min(Math.round((currentStep / totalSteps) * 100), 100);
      setProgress(nextProgress);

      const msgIdx = Math.min(
        Math.floor((nextProgress / 100) * statusMessages.length),
        statusMessages.length - 1
      );
      setMessageIndex(msgIdx);

      if (nextProgress >= 100) {
        clearInterval(timer);
        setIsFadingOut(true);
        setTimeout(() => {
          if (onComplete) onComplete();
        }, 400);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [minDurationMs, onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white transition-opacity duration-400 ${
        isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      style={{
        backgroundImage: `
          radial-gradient(circle at 50% 35%, rgba(37, 99, 235, 0.22) 0px, transparent 60%),
          radial-gradient(circle at 80% 80%, rgba(147, 51, 234, 0.15) 0px, transparent 50%),
          radial-gradient(circle at 20% 80%, rgba(6, 182, 212, 0.12) 0px, transparent 50%)
        `,
      }}
    >
      <div className="flex flex-col items-center max-w-md w-full px-6 text-center space-y-8 animate-in zoom-in-95 duration-300">
        {/* Animated Brand Icon Box */}
        <div className="relative">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 flex items-center justify-center shadow-2xl shadow-blue-500/40 animate-pulse">
            <Box className="w-10 h-10 text-white" />
          </div>
          <div className="absolute -inset-1 bg-gradient-to-tr from-blue-500 to-cyan-400 rounded-3xl blur opacity-30 -z-10 animate-pulse"></div>
        </div>

        {/* Kinetic Animated App Name: T - E - R - M - L - Y - X */}
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2 sm:gap-3 text-4xl sm:text-5xl font-black tracking-widest text-slate-100">
            {letters.map((char, index) => {
              // Calculate highlight threshold for each letter
              const letterThreshold = (index / letters.length) * 100;
              const isRevealed = progress >= letterThreshold;
              const isCurrent = progress >= letterThreshold && progress < ((index + 1) / letters.length) * 100;

              return (
                <span
                  key={index}
                  className={`transition-all duration-300 transform ${
                    isRevealed
                      ? isCurrent
                        ? "text-blue-400 scale-125 drop-shadow-[0_0_20px_rgba(59,130,246,0.9)]"
                        : "text-white scale-100 drop-shadow-[0_0_10px_rgba(255,255,255,0.4)]"
                      : "text-slate-700 scale-90 opacity-40"
                  }`}
                  style={{
                    transitionDelay: `${index * 40}ms`,
                  }}
                >
                  {char}
                </span>
              );
            })}
          </div>

          <p className="text-xs font-bold uppercase tracking-widest text-blue-400/80 pt-1">
            Vendor &amp; Contract Renewal Tracker
          </p>
        </div>

        {/* Progress Bar & Percentage */}
        <div className="w-full space-y-3">
          <div className="w-full bg-slate-900 border border-slate-800 rounded-full h-2.5 p-0.5 overflow-hidden shadow-inner">
            <div
              className="bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400 h-full rounded-full transition-all duration-75 ease-out shadow-lg shadow-blue-500/50"
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span className="truncate max-w-[260px] text-left text-slate-300">
              {statusMessages[messageIndex]}
            </span>
            <span className="font-bold text-blue-400">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
