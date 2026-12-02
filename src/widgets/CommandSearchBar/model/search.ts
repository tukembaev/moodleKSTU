export interface SearchTheme {
  id: string;
  title: string;
  course_id: string;
  discipline_name: string;
}

export interface SearchFile {
  id: string;
  file: string;
  file_names: string;
  course_id: string;
  discipline_name: string;
  theme_id: string;
}

export interface SearchTest {
  id: string;
  title: string;
  course_id: string;
  discipline_name: string;
  is_open: boolean;
}

export interface SearchBar {
  study_tasks: SearchTheme[];
  files: SearchFile[];
  tests: SearchTest[];
}
