import { useEffect } from "react";
import { skillGroups } from "@/data/portfolio";
import { universe, useUniverse } from "@/lib/universe-store";

const total = skillGroups.reduce((n, g) => n + g.skills.length, 0);

export default function SkillExplorer() {
  const selected = useUniverse((s) => s.selected);
  const hovered = useUniverse((s) => s.hovered);
  const group = selected === null ? null : skillGroups[selected];
  const { select, hover } = universe.getState();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && universe.getState().selected !== null)
        universe.getState().select(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="explorer glass">
      <p className="eyebrow">Skill system</p>
      <p className="explorer-hint">
        <span className="when-webgl">
          Each planet is a part of my toolbox. Tap one, or pick a group below.
        </span>
        <span className="when-no-webgl">
          My toolbox, grouped the way I use it.
        </span>
      </p>
      <ul className="explorer-list" role="list">
        {skillGroups.map((g, i) => (
          <li key={g.id}>
            <button
              type="button"
              className={`explorer-item${hovered === i ? " is-hovered" : ""}`}
              aria-pressed={selected === i}
              aria-controls="skill-detail"
              onClick={() => select(selected === i ? null : i)}
              onPointerEnter={() => hover(i)}
              onPointerLeave={() => hover(null)}
              onFocus={() => hover(i)}
              onBlur={() => hover(null)}
              style={{ "--planet": g.color } as React.CSSProperties}
            >
              <span className="explorer-dot" aria-hidden="true" />
              <span className="explorer-name">{g.name}</span>
              <span
                className="explorer-count"
                aria-label={`${g.skills.length} skills`}
              >
                {g.skills.length}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div id="skill-detail" className="explorer-detail" aria-live="polite">
        {group ? (
          <div
            key={group.id}
            className="explorer-panel"
            style={{ "--planet": group.color } as React.CSSProperties}
          >
            <h3 className="explorer-title">{group.name}</h3>
            <p className="explorer-blurb">{group.blurb}</p>
            <ul className="chips" role="list">
              {group.skills.map((s) => (
                <li key={s} className="chip">
                  {s}
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="link-button"
              onClick={() => select(null)}
            >
              ← Back to the whole system
            </button>
          </div>
        ) : (
          <div className="explorer-panel">
            <p className="explorer-blurb">
              {skillGroups.length} groups and {total} tools I use in production.
            </p>
            <ul className="chips chips-sm" role="list">
              {skillGroups.flatMap((g) =>
                g.skills.map((s) => (
                  <li
                    key={`${g.id}-${s}`}
                    className="chip"
                    style={{ "--planet": g.color } as React.CSSProperties}
                  >
                    {s}
                  </li>
                )),
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
