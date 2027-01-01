import { describe, expect, it } from 'vitest';
import { COURSES, loadCourses, parseCsv } from './courses';

describe('course CSVs', () => {
  it('skips the header and BOM, and keeps quoted commas, quotes and line breaks', () => {
    const csv = '\uFEFFLearnable,Definition\r\nλοιπόν,so; well\r\n"όπως","like, as"\r\nμα,"say ""but""\nor yet"\r\n';
    expect(parseCsv(csv)).toEqual([
      ['λοιπόν', 'so; well'],
      ['όπως', 'like, as'],
      ['μα', 'say "but"\nor yet'],
    ]);
  });

  it('reads a last row without a line break and drops blank or incomplete rows', () => {
    expect(parseCsv('a,b\nx,\n,y\nonly\nγη,earth')).toEqual([['γη', 'earth']]);
  });

  it('loads every entry from the four cleaned courses', async () => {
    const courses = await loadCourses();
    expect(courses.map((c) => [c.id, c.entries.length])).toEqual([
      ['top5000', 4306],
      ['colloquial', 264],
      ['advanced', 755],
      ['b2', 2772],
    ]);
    expect(courses[0].entries[0]).toEqual(['λοιπόν', 'so; well']);
    expect(courses.map((c) => c.id)).toEqual(COURSES.map((c) => c.id));
  });
});
