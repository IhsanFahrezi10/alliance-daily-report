"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type ThemeContextType = {
  theme: string;
  mode: string;
  savedTheme: string;
  savedMode: string;
  previewTheme: string | null;
  setPreviewTheme: (t: string | null) => void;
};

const ThemeContext = createContext<ThemeContextType>({
  theme: "classic",
  mode: "light",
  savedTheme: "classic",
  savedMode: "light",
  previewTheme: null,
  setPreviewTheme: () => {},
});

function normalizeTheme(theme: string): string {
  const map: Record<string, string> = {
    blue: "classic",
    green: "forest",
    purple: "midnight",
    orange: "sunset",
    red: "sunset",
    pink: "sakura",
  };
  return map[theme] ?? theme;
}

export function ThemeProvider({
  initialTheme,
  initialMode,
  children,
}: {
  initialTheme: string;
  initialMode: string;
  children: ReactNode;
}) {
  const [previewTheme, setPreviewTheme] = useState<string | null>(null);
  const activeTheme = normalizeTheme(previewTheme || initialTheme);
  const activeMode = initialMode || "light";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", activeMode === "dark");
  }, [activeMode]);

  return (
    <ThemeContext.Provider
      value={{
        theme: activeTheme,
        mode: activeMode,
        savedTheme: normalizeTheme(initialTheme),
        savedMode: initialMode,
        previewTheme,
        setPreviewTheme,
      }}
    >
      <div
        className={`theme-${activeTheme} ${activeMode === "dark" ? "dark" : ""} min-h-screen text-ink flex flex-col w-full`}
        data-theme={activeTheme}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);