import { useEffect, useState } from "react";
import { isDone } from "../lib/dates";
import { sx } from "../lib/sx";
import type { Course, Item } from "../types/domain";
import { Ico, Modal, P, S } from "./ui";

type Kind = "due" | "study" | "class";
const KINDS: { k: Kind; label: string; note: string }[] = [
  { k: "due", label: "Due dates", note: "⏰ Due and ✅ Done events" },
  { k: "study", label: "Study blocks", note: "📚 Study time" },
  { k: "class", label: "Class times", note: "🏫 Weekly class meetings" },
];

export interface RemoveChoice {
  kinds: Kind[];
  course_ids: string[] | null;
  item_ids: string[] | null;
  past: boolean;
}

/** Pick what to take out of Google Calendar or Outlook: kinds, classes, and how far back. */
export function RemoveDialog({ open, calendar, courses, items, onClose, onRemove, onRemoveAll }: {
  open: boolean; calendar: string; courses: Course[]; items: Item[];
  onClose: () => void; onRemove: (c: RemoveChoice) => void; onRemoveAll: () => void;
}) {
  const list = courses.filter((c) => !c.deleted_at);
  const [kinds, setKinds] = useState<Kind[]>(["due", "study", "class"]);
  const [picked, setPicked] = useState<string[]>([]);
  const [doneOnly, setDoneOnly] = useState(false);
  const [past, setPast] = useState(false);
  const [sure, setSure] = useState(false);

  useEffect(() => {
    if (!open) return;
    setKinds(["due", "study", "class"]); setPicked(list.map((c) => c.id)); setDoneOnly(false); setPast(false); setSure(false);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const allClasses = picked.length === list.length;
  const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
  const canGo = kinds.length > 0 && picked.length > 0;

  const go = () => {
    const now = new Date();
    const needItems = doneOnly || !allClasses;
    const item_ids = needItems
      ? items.filter((it) => picked.includes(it.course_id) && (!doneOnly || isDone(it, now))).map((it) => it.id)
      : null;
    onRemove({ kinds, course_ids: allClasses ? null : picked, item_ids, past });
    onClose();
  };

  const chip = (on: boolean) => sx("display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 12px; border-radius: 17px; font-size: 13px; font-weight: 700; cursor: pointer; " +
    (on ? "background: var(--primary-bg); color: var(--primary-text); border: 1px solid var(--primary-bg);" : "background: transparent; color: var(--text); border: 1px solid var(--line-strong);"));
  const row = sx("display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface-2); color: var(--text); cursor: pointer; text-align: left; font-size: 13px;");
  const box = (on: boolean) => (
    <span aria-hidden="true" style={sx("width: 20px; height: 20px; flex-shrink: 0; border-radius: 6px; display: flex; align-items: center; justify-content: center; " + (on ? "background: var(--primary-bg); color: var(--primary-text);" : "border: 1.5px solid var(--line-strong);"))}>
      {on && <Ico d={P.check} size={13} sw={2.8} />}
    </span>
  );

  return (
    <Modal open={open} label={`Choose what to remove from ${calendar}`} onClose={onClose} z={25}
      box="width: 100%; max-width: 440px; max-height: calc(100vh - 32px); overflow-y: auto; box-sizing: border-box; padding: 22px; display: flex; flex-direction: column; gap: 16px; border-radius: 20px; background: var(--panel); border: 1px solid var(--line-strong); box-shadow: var(--shadow); color: var(--text); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);">
      <div style={sx("display: flex; flex-direction: column; gap: 4px;")}>
        <h2 style={sx("margin: 0; font-size: 18px; line-height: 1.3; font-weight: 800;")}>Remove from {calendar}</h2>
        <span style={sx("font-size: 13px; line-height: 1.5; color: var(--text-2);")}>Only events this app added. Your plan here stays.</span>
      </div>

      <fieldset style={sx("margin: 0; padding: 0; border: 0; display: flex; flex-direction: column; gap: 8px;")}>
        <legend style={sx("margin: 0 0 8px; padding: 0; font-size: 13px; font-weight: 800;")}>What</legend>
        {KINDS.map(({ k, label, note }) => (
          <button key={k} type="button" role="checkbox" aria-checked={kinds.includes(k)} onClick={() => setKinds(toggle(kinds, k))} style={row}>
            {box(kinds.includes(k))}
            <span style={sx("display: flex; flex-direction: column; gap: 1px;")}>
              <span style={sx("font-weight: 700;")}>{label}</span>
              <span style={sx("font-size: 12px; color: var(--text-2);")}>{note}</span>
            </span>
          </button>
        ))}
        {kinds.includes("due") && (
          <button type="button" role="checkbox" aria-checked={doneOnly} onClick={() => setDoneOnly(!doneOnly)} style={sx("display: flex; align-items: center; gap: 10px; margin-left: 12px; padding: 4px 0; border: 0; background: transparent; color: var(--text); font-size: 13px; font-weight: 700; cursor: pointer; text-align: left;")}>
            {box(doneOnly)}Only due dates marked done
          </button>
        )}
      </fieldset>

      {list.length > 0 && (
        <fieldset style={sx("margin: 0; padding: 0; border: 0; display: flex; flex-direction: column; gap: 8px;")}>
          <legend style={sx("margin: 0 0 8px; padding: 0; font-size: 13px; font-weight: 800;")}>Classes</legend>
          <div style={sx("display: flex; flex-wrap: wrap; gap: 8px;")}>
            <button type="button" aria-pressed={allClasses} onClick={() => setPicked(allClasses ? [] : list.map((c) => c.id))} style={chip(allClasses)}>All</button>
            {list.map((c) => {
              const on = picked.includes(c.id);
              return (
                <button key={c.id} type="button" aria-pressed={on} onClick={() => setPicked(toggle(picked, c.id))} style={chip(on && !allClasses)}>
                  <span aria-hidden="true" style={sx(`width: 8px; height: 8px; border-radius: 4px; background: var(--${c.color});`)} />{c.code}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset style={sx("margin: 0; padding: 0; border: 0; display: flex; flex-direction: column; gap: 8px;")}>
        <legend style={sx("margin: 0 0 8px; padding: 0; font-size: 13px; font-weight: 800;")}>When</legend>
        <div role="radiogroup" style={sx("display: flex; flex-wrap: wrap; gap: 8px;")}>
          <button type="button" role="radio" aria-checked={!past} onClick={() => setPast(false)} style={chip(!past)}>Upcoming only</button>
          <button type="button" role="radio" aria-checked={past} onClick={() => setPast(true)} style={chip(past)}>Past ones too</button>
        </div>
      </fieldset>

      <span style={sx("font-size: 12px; line-height: 1.5; color: var(--muted);")}>
        Class times repeat weekly, so removing one removes the whole series. Sending your schedule again adds upcoming events back.
      </span>

      <div style={sx("display: flex; justify-content: flex-end; gap: 10px;")}>
        <button type="button" onClick={onClose} style={sx(S.outline)}>Keep it</button>
        <button type="button" disabled={!canGo} onClick={go}
          style={sx(S.primary + " background: var(--weekend); color: #fff;" + (canGo ? "" : " opacity: 0.5; cursor: not-allowed;"))}>Remove</button>
      </div>

      <div style={sx("display: flex; flex-direction: column; gap: 8px; padding-top: 12px; border-top: 1px solid var(--line);")}>
        {sure ? (
          <>
            <span style={sx("font-size: 13px; line-height: 1.5; color: var(--text-2);")}>This deletes the whole Syllabus Planner calendar there, past and upcoming. Your other calendars aren't touched.</span>
            <div style={sx("display: flex; gap: 8px;")}>
              <button type="button" onClick={() => { onRemoveAll(); onClose(); }} style={sx(S.smallOutline + " border-color: var(--weekend); color: var(--weekend);")}>Delete the calendar</button>
              <button type="button" onClick={() => setSure(false)} style={sx(S.smallOutline)}>Cancel</button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => setSure(true)} style={sx("align-self: flex-start; padding: 0; border: 0; background: transparent; color: var(--text-2); font-size: 12px; font-weight: 700; cursor: pointer; text-decoration: underline;")}>
            Remove everything instead
          </button>
        )}
      </div>
    </Modal>
  );
}
