/** A Greek term and its English definition. */
export type Entry = [greek: string, english: string];

export interface CourseInfo {
  id: string;
  title: string;
  author: string;
}

export interface Course extends CourseInfo {
  entries: Entry[];
}

/** Parses a course CSV: a header row, then Greek and English columns, with quoted fields allowed. */
export function parseCsv(text: string): Entry[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows.slice(1).filter((r) => r.length === 2 && r[0].trim() && r[1].trim()) as Entry[];
}

export const COURSES: CourseInfo[] = [
  { id: 'top5000', title: 'Top 5000 Words in Greek', author: 'SilentShuffle' },
  { id: 'colloquial', title: 'Colloquial Modern Greek', author: 'SilentShuffle' },
  { id: 'advanced', title: 'Advanced Modern Greek', author: 'SilentShuffle' },
  { id: 'b2', title: 'Klik sta Ellenika B2', author: 'greekaz' },
];

/** Every course with its words, from the cleaned CSVs in `cleaned-courses/`. */
export async function loadCourses(): Promise<Course[]> {
  const { CSV } = await import('./courseCsv');
  return COURSES.map((c) => ({ ...c, entries: parseCsv(CSV[c.id]) }));
}
