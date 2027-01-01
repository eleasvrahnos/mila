import type { WordForms } from '../lib/forms';

const LAYOUT = {
  noun: { cols: [['sg', 'singular'], ['pl', 'plural']], rows: [['nom', 'nominative'], ['gen', 'genitive'], ['acc', 'accusative']], code: (r: string, c: string) => `${r}.${c}` },
  adj: {
    cols: [['m', 'masculine'], ['f', 'feminine'], ['n', 'neuter']],
    rows: [['nom.sg', 'nom. sing.'], ['gen.sg', 'gen. sing.'], ['acc.sg', 'acc. sing.'], ['nom.pl', 'nom. plural'], ['gen.pl', 'gen. plural'], ['acc.pl', 'acc. plural']],
    code: (r: string, c: string) => `${c}.${r}`,
  },
  verb: {
    cols: [['pres', 'present'], ['impf', 'past cont.'], ['aor', 'simple past'], ['fut', 'future']],
    rows: [['1sg', 'I'], ['2sg', 'you'], ['3sg', 'he/she/it'], ['1pl', 'we'], ['2pl', 'you (pl.)'], ['3pl', 'they']],
    code: (r: string, c: string) => `${c}.${r}`,
  },
};

/** A word's declension or conjugation, leaving out rows and columns Wiktionary doesn't have. */
export default function FormsTable({ forms }: { forms: WordForms }) {
  const layout = LAYOUT[forms.pos];
  const has = (r: string, c: string) => Boolean(forms.forms[layout.code(r, c)]);
  const cols = layout.cols.filter(([c]) => layout.rows.some(([r]) => has(r, c)));
  const rows = layout.rows.filter(([r]) => cols.some(([c]) => has(r, c)));
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="text-left text-[0.8rem]">
        <thead>
          <tr>
            <th />
            {cols.map(([c, label]) => (
              <th key={c} className="px-2 py-1 font-semibold text-muted">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([r, label]) => (
            <tr key={r} className="border-t border-line">
              <th className="py-1 pr-2 font-normal whitespace-nowrap text-muted">{label}</th>
              {cols.map(([c]) => (
                <td key={c} lang="el" className="px-2 py-1 whitespace-nowrap">
                  {forms.forms[layout.code(r, c)] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
