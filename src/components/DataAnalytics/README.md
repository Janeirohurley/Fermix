# DataAnalytics components

This folder contains components used for the Data Analytics module in the Fermix app.

Purpose
- Provide UI building blocks to browse, filter, configure and export form submissions.

Main components
- `FormSelector.tsx` — select a form and quick-select buttons.
- `FieldConfigurator.tsx` — choose which fields/columns are visible and save/load views.
- `SavedViewsPanel.tsx` — manage saved view presets.
- `DataTableView.tsx` — main table view with sorting, filtering, selection and export.
- `DataGridView.tsx` — card/grid view of records.
- `CollapsibleComponent.tsx` — small wrapper to collapse sections.

Conventions
- Props for list-like components share a common shape (filteredSubmissions, visibleFieldsArray, pagination props). Consider importing types from `./types`.
- Selection logic is encapsulated in `hooks/useSelection.ts` (preferred) instead of local state in components.

Suggestions
- Use `useSelection` for selection behaviour so selection can be reused and tested.
- Split `DataTableView` into smaller components (Toolbar, Header, Row, Pagination) for readability.
- Add keyboard navigation and ARIA roles for accessibility.

Where to start
- Read `DataTableView.tsx` for the main behaviour and then `hooks/useSelection.ts` for selection API.
