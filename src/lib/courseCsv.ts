import advanced from '../../cleaned-courses/advanced-modern-greek by SilentShuffle [1164574]_(~755) - cleaned.csv?raw';
import colloquial from '../../cleaned-courses/colloquial-modern-greek by SilentShuffle [987938]_(~264) - cleaned.csv?raw';
import b2 from '../../cleaned-courses/klik-sta-ellenika-biblio-b2 by greekaz [1711389]_(2772) - cleaned.csv?raw';
import top5000 from '../../cleaned-courses/top-5000-words-in-greek by SilentShuffle [426582]_(4306) - cleaned.csv?raw';

/** The cleaned course CSVs by course id. Loaded on its own, since it's most of the app's size. */
export const CSV: Record<string, string> = { top5000, colloquial, advanced, b2 };
