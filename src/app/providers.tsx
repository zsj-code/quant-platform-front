"use client";

import { ConfigProvider, theme } from "antd";
import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

type AppTheme = "light" | "dark";
export type AppRole = "admin" | "research" | "trade";

type ThemeContextValue = {
  theme: AppTheme;
  setTheme: (t: AppTheme) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

type RoleContextValue = {
  role: AppRole;
  setRole: (r: AppRole) => void;
};

const RoleContext = createContext<RoleContextValue | null>(null);

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useAppTheme must be used within Providers");
  return ctx;
}

export function useAppRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useAppRole must be used within Providers");
  return ctx;
}

const STORAGE_KEY = "quant-ai.theme";
const ROLE_STORAGE_KEY = "quant-ai.role";

export default function Providers({ children }: { children: ReactNode }) {
  const [appTheme, setAppTheme] = useState<AppTheme>("light");
  const [role, setRole] = useState<AppRole>("trade");

  useEffect(() => {
    const stored =
      typeof window !== "undefined"
        ? (window.localStorage.getItem(STORAGE_KEY) as AppTheme | null)
        : null;

    if (stored === "light" || stored === "dark") {
      setAppTheme(stored);
      return;
    }

    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    setAppTheme(prefersDark ? "dark" : "light");
  }, []);

  useEffect(() => {
    const stored =
      typeof window !== "undefined"
        ? (window.localStorage.getItem(ROLE_STORAGE_KEY) as AppRole | null)
        : null;

    if (stored === "admin" || stored === "research" || stored === "trade") {
      setRole(stored);
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = appTheme;
    try {
      window.localStorage.setItem(STORAGE_KEY, appTheme);
    } catch {
      // ignore storage errors (e.g. privacy mode)
    }
  }, [appTheme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // ignore storage errors (e.g. privacy mode)
    }
  }, [role]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: appTheme,
      setTheme: setAppTheme,
      toggleTheme: () =>
        setAppTheme((t) => (t === "dark" ? "light" : "dark")),
    }),
    [appTheme]
  );

  const roleValue = useMemo<RoleContextValue>(
    () => ({ role, setRole }),
    [role]
  );

  return (
    <RoleContext.Provider value={roleValue}>
      <ThemeContext.Provider value={value}>
        <ConfigProvider
          theme={{
            algorithm:
              appTheme === "dark"
                ? theme.darkAlgorithm
                : theme.defaultAlgorithm,
            token: {
              colorPrimary: "#1677ff",
              borderRadius: 8,
            },
          }}
        >
          {children}
        </ConfigProvider>
      </ThemeContext.Provider>
    </RoleContext.Provider>
  );
}

