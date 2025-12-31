import type { SavedView } from "./types";

// Shared props for data views (table/grid)
export type DataViewProps = {
    filteredSubmissions: import("../../../db/db").FormSubmission[];
    visibleFieldsArray: string[];
    currentPage: number;
    setCurrentPage: (p: number | ((prev: number) => number)) => void;
    itemsPerPage: number;
    searchTerm: string;
    setSearchTerm: (s: string | ((prev: string) => string)) => void;
};

export type { SavedView };
