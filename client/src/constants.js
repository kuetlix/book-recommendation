// Values for the filter dropdowns. The genres match the tags saved by ml/seed.py
export const GENRES = [
  "fiction",
  "fantasy",
  "classics",
  "adventure",
  "science-fiction",
  "historical-fiction",
  "young-adult",
];

export const LANGUAGES = [{ value: "eng", label: "English" }];

// "value" is what the backend expects in the ?sort= parameter
export const SORT_OPTIONS = [
  { value: "highest_rated", label: "Highest rated" },
  { value: "most_rated", label: "Most rated" },
  { value: "most_reviewed", label: "Most reviewed" },
  { value: "newest", label: "Publication year (newest first)" },
];

export const EMPTY_FILTERS = {
  search: "",
  author: "",
  tag: "",
  yearFrom: "",
  yearTo: "",
  language: "",
  minRating: "",
  sort: "",
};