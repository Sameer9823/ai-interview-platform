"use client";

import { useState, useEffect, type ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "@/astryx-themes";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<"light" | "dark">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const cookie = document.cookie
      .split("; ")
      .find(row => row.startsWith("ip-theme="))
      ?.split("=")[1];
    if (cookie === "light" || cookie === "dark") {
      setMode(cookie);
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setMode("dark");
    } else {
      setMode("light");
    }
    setMounted(true);
  }, []);

  const toggleMode = () => {
    const next = mode === "dark" ? "light" : "dark";
    setMode(next);
    document.cookie = `ip-theme=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.dataset.theme = next;
  };

  if (!mounted) {
    return <Theme theme={themes[defaultThemeSlug]} mode="dark">{children}</Theme>;
  }

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={mode}>
      {children}
    </Theme>
  );
}

export function useThemeMode() {
  const [mode, setMode] = useState<"light" | "dark">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const cookie = document.cookie
      .split("; ")
      .find(row => row.startsWith("ip-theme="))
      ?.split("=")[1];
    if (cookie === "light" || cookie === "dark") {
      setMode(cookie);
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setMode("dark");
    } else {
      setMode("light");
    }
    setMounted(true);
  }, []);

  const toggleMode = () => {
    const next = mode === "dark" ? "light" : "dark";
    setMode(next);
    document.cookie = `ip-theme=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.dataset.theme = next;
  };

  return { mode, toggleMode, mounted };
}