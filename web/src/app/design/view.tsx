"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun, Monitor } from "lucide-react";
import "./design.css";
import { Colour, Typography, Scales, Controls, Feedback, DataDisplay, Patterns } from "./sections";

type Theme = "light" | "dark" | "system";
type Direction = "calm" | "compact";

const NAV = [["colour", "Colour"], ["type", "Typography"], ["scales", "Space, radius, elevation"], ["controls", "Controls"], ["feedback", "Feedback and overlays"], ["data", "Data display"], ["patterns", "Screens"]] as const;

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); window.addEventListener("storage", cb); return () => { listeners.delete(cb); window.removeEventListener("storage", cb); }; };

/** A value kept in localStorage, safe for server rendering (the server always sees the default). */
function useStored<T extends string>(key: string, fallback: T): [T, (v: T) => void] {
  const value = useSyncExternalStore(subscribe, () => (localStorage.getItem(key) as T | null) ?? fallback, () => fallback);
  return [value, (v: T) => { localStorage.setItem(key, v); listeners.forEach((l) => l()); }];
}

const subscribeDark = (cb: () => void) => { const mq = window.matchMedia("(prefers-color-scheme: dark)"); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); };

export default function View() {
  const [theme, setTheme] = useStored<Theme>("ds-theme", "light");
  const [direction, setDirection] = useStored<Direction>("ds-direction", "calm");
  const systemDark = useSyncExternalStore(subscribeDark, () => window.matchMedia("(prefers-color-scheme: dark)").matches, () => false);
  const resolved = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  return (
    <div className="ds" data-theme={resolved} data-direction={direction} style={{ minHeight: "100vh" }}>
      <div className="ds-top">
        <span className="brand">Synqonix <span className="badge tag">preview</span></span>
        <span className="sp" />
        <div className="seg" role="group" aria-label="Direction">
          {(["calm", "compact"] as const).map((d) => (
            <button key={d} aria-pressed={direction === d} onClick={() => setDirection(d)}>{d === "calm" ? "A · Calm" : "B · Compact"}</button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="Theme">
          {([["light", Sun, "Light"], ["dark", Moon, "Dark"], ["system", Monitor, "System"]] as const).map(([t, Icon, label]) => (
            <button key={t} aria-pressed={theme === t} onClick={() => setTheme(t)}><Icon aria-hidden /> {label}</button>
          ))}
        </div>
      </div>
      <div className="ds-layout">
        <nav className="ds-toc" aria-label="Sections">{NAV.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>
        <main className="ds-main">
          <section className="ds-sec" aria-labelledby="intro">
            <header>
              <h2 id="intro">Design direction</h2>
              <p>
                Two ways to carry the same palette and components. <b>Calm</b> has roomy rows, softer corners and a light sidebar. <b>Compact</b> has tighter rows,
                sharper corners and a purple sidebar. Switch direction and theme at the top; nothing here touches the real app.
              </p>
            </header>
          </section>
          <Colour /><Typography /><Scales /><Controls /><Feedback /><DataDisplay /><Patterns />
        </main>
      </div>
    </div>
  );
}
