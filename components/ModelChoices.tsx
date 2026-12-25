import { LockKeyhole } from "lucide-react";
import type { ModelChoice } from "@/lib/game/types";

export function ModelChoices({ options, selected, select, onGuess, disabled, submitting }: {
  options: ModelChoice[];
  selected: string;
  select: (id: string) => void;
  onGuess: () => void;
  disabled: boolean;
  submitting: boolean;
}) {
  return (
    <aside className="suspects">
      <p className="eyebrow"><span>02</span> IDENTIFICATION</p>
      <h2>Who’s on the line?</h2>
      <fieldset className="suspect-list" disabled={submitting}>
        <legend className="sr-only">Choose the mystery model</legend>
        {options.map(({ id, name }, index) => (
          <label key={id} className={selected === id ? "selected" : ""}>
            <input type="radio" name="suspect" value={id} checked={selected === id} onChange={() => select(id)} />
            <span>0{index + 1}</span><strong>{name}</strong><i />
          </label>
        ))}
      </fieldset>
      <button className="primary lock-button" disabled={!selected || disabled} onClick={onGuess}>
        {submitting ? "Locking guess…" : "Lock in guess"} <LockKeyhole size={17} />
      </button>
    </aside>
  );
}
