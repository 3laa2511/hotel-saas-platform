import { Check, type LucideIcon } from "lucide-react";

export type WorkspaceChoice<K extends string> = {
  id: K;
  label: string;
  icon?: LucideIcon;
};

/** A responsive, keyboard-accessible selection of actual workspace views.
 * The caller owns selection, access filtering and all business actions. */
export function WorkspaceChoices<K extends string>({
  label, choices, selected, onSelect, disabled = false,
}: {
  label: string;
  choices: readonly WorkspaceChoice<K>[];
  selected: K | null;
  onSelect: (id: K) => void;
  disabled?: boolean;
}) {
  return (
    <nav aria-label={label} className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {choices.map(({ id, label: title, icon: Icon }) => (
        <button key={id} type="button" disabled={disabled} aria-pressed={selected === id}
          onClick={() => onSelect(id)} className="meridian-choice">
          {Icon && <span className="meridian-choice-icon" aria-hidden="true"><Icon size={19} /></span>}
          <span className="min-w-0 flex-1 break-words">{title}</span>
          {selected === id && <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />}
        </button>
      ))}
    </nav>
  );
}
