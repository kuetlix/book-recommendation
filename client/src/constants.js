// Genre (tag) values come from the books.tags column in the database
export const GENRES = [
  "fiction", "fantasy", "contemporary", "young-adult", "romance",
  "classics", "historical-fiction", "mystery", "science-fiction",
  "literature", "adventure", "paranormal", "children", "non-fiction",
  "chick-lit", "thriller", "humor", "drama", "history", "biography",
  "horror", "dystopian", "philosophy", "graphic-novels", "poetry",
];

// Language values are stored exactly like this in the books.language column
export const LANGUAGES = [
  { value: "eng", label: "English" },
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "en-CA", label: "English (Canada)" },
  { value: "ara", label: "Arabic" },
  { value: "spa", label: "Spanish" },
  { value: "fre", label: "French" },
  { value: "ger", label: "German" },
];

// Sort options from the proposal (values are checked by the server whitelist)
export const SORT_OPTIONS = [
  { value: "highest_rated", label: "Highest rated" },
  { value: "most_rated", label: "Most rated" },
  { value: "most_reviewed", label: "Most reviewed" },
  { value: "newest", label: "Publication year (newest first)" },
];

// Starting (empty) values of the filter form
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