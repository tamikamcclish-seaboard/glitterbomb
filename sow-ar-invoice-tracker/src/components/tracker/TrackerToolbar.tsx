import type { Filter } from "./types";
import { filterLabels } from "../../lib/lcarsCopy";

type TrackerToolbarProps = {
  filter: Filter;
  query: string;
  onQueryChange: (value: string) => void;
  onFilterChange: (value: Filter) => void;
  onAdd: () => void;
  onReset: () => void;
};

export function TrackerToolbar({ filter, query, onQueryChange, onFilterChange, onAdd, onReset }: TrackerToolbarProps) {
  return (
    <section className="tracker-toolbar" aria-label="Command filters and actions">
      <input
        className="tracker-input tracker-toolbar__search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Query project, vendor, or command state..."
      />
      <select className="tracker-input tracker-toolbar__select" value={filter} onChange={(e) => onFilterChange(e.target.value as Filter)}>
        <option value="All">{filterLabels.All}</option>
        <option value="Pending SOW">{filterLabels["Pending SOW"]}</option>
        <option value="Decision Needed">{filterLabels["Decision Needed"]}</option>
        <option value="Rejected">{filterLabels.Rejected}</option>
        <option value="Amount Over SOW">{filterLabels["Amount Over SOW"]}</option>
        <option value="Ready Closeout">{filterLabels["Ready Closeout"]}</option>
      </select>
      <button className="tracker-button tracker-button--primary" onClick={onAdd}>
        Initiate Record
      </button>
      <button className="tracker-button tracker-button--secondary" onClick={onReset}>
        Clear Parameters
      </button>
    </section>
  );
}