import { dayNumber } from './dates';
import type { Meaning } from './progress';

export interface Quiz {
  question: string;
  options: string[];
  /** Index of the right option. */
  correct: number;
  /** Shown once you pick the right option. */
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  /** `example` is "Greek — English". */
  vocab: { id: string; greek: string; english: string; example: string }[];
  grammar: Quiz & { id: string; title: string; text: string; example: string };
  reading: Quiz & { title: string; passage: string; hint: string; translation: string };
}

/** Original starter lessons. One a day, in turn. */
export const LESSONS: Lesson[] = [
  {
    id: 'neighborhood',
    title: 'Around the neighborhood',
    description: 'A neighborhood change and the people it affects.',
    vocab: [
      { id: 'neighborhood', greek: 'η γειτονιά', english: 'neighborhood', example: 'Η γειτονιά έχει ένα μικρό πάρκο. — The neighborhood has a small park.' },
      { id: 'residents', greek: 'οι κάτοικοι', english: 'residents', example: 'Οι κάτοικοι συζητούν για το πάρκο. — The residents are discussing the park.' },
      { id: 'change', greek: 'η αλλαγή', english: 'change', example: 'Η αλλαγή αρχίζει τον Μάιο. — The change begins in May.' },
    ],
    grammar: {
      id: 'present-continuous',
      title: 'The present can describe an ongoing action',
      text: 'Greek often uses the present tense both for habitual actions and for something happening now. Context tells you which meaning fits.',
      example: 'Οι κάτοικοι συζητούν. — The residents are discussing / discuss.',
      question: 'In this story, what does συζητούν describe?',
      options: ['The residents are discussing', 'The residents discussed yesterday', 'The residents will discuss next year'],
      correct: 0,
      explanation: 'The residents are discussing (or discuss); context helps distinguish the meaning.',
    },
    reading: {
      title: 'Ένα πάρκο για όλους',
      passage:
        'Στη γειτονιά της Μαρίας υπάρχει ένα μικρό πάρκο. Ο δήμος θέλει να κάνει μια αλλαγή: να βάλει περισσότερα δέντρα και παγκάκια. Οι κάτοικοι συζητούν την πρόταση. Η Μαρία πιστεύει ότι το πάρκο θα γίνει πιο όμορφο.',
      hint: 'Look for who is proposing a change and what might be added.',
      translation:
        "There is a small park in Maria's neighborhood. The municipality wants to make a change: to add more trees and benches. The residents are discussing the proposal. Maria believes the park will become more beautiful.",
      question: 'What does the municipality want to add?',
      options: ['Trees and benches', 'Shops and a road', 'A school and a library'],
      correct: 0,
      explanation: 'The text says περισσότερα δέντρα και παγκάκια: more trees and benches.',
    },
  },
  {
    id: 'transport',
    title: 'Getting around',
    description: 'A bus route and a change to the daily commute.',
    vocab: [
      { id: 'route', greek: 'η διαδρομή', english: 'route; journey', example: 'Η διαδρομή είναι σύντομη. — The journey is short.' },
      { id: 'bus', greek: 'το λεωφορείο', english: 'bus', example: 'Το λεωφορείο φεύγει στις οκτώ. — The bus leaves at eight.' },
      { id: 'station', greek: 'η στάση', english: 'stop (for a bus, etc.)', example: 'Η στάση είναι κοντά στο σπίτι. — The stop is near the house.' },
    ],
    grammar: {
      id: 'future-tha',
      title: 'Talking about the future with θα',
      text: 'The particle θα comes before a verb to refer to the future. Verb forms can change depending on whether an action is viewed as ongoing or as a whole.',
      example: 'Το λεωφορείο θα περνά κάθε πρωί. — The bus will pass every morning.',
      question: 'What does θα περνά κάθε πρωί mean here?',
      options: ['It passed this morning', 'It will pass every morning', 'It is not passing'],
      correct: 1,
      explanation: 'It will pass every morning. Θα points to the future; κάθε πρωί indicates a repeated action.',
    },
    reading: {
      title: 'Μια νέα διαδρομή',
      passage:
        'Από τη Δευτέρα, ένα λεωφορείο θα περνά από τη γειτονιά του Νίκου. Η νέα διαδρομή συνδέει την πλατεία με το νοσοκομείο. Η στάση είναι κοντά στο σπίτι του. Ο Νίκος ελπίζει ότι τώρα θα πηγαίνει πιο εύκολα στη δουλειά.',
      hint: 'The story is about a new route. Look for its endpoints and why Nikos likes it.',
      translation:
        "Starting Monday, a bus will pass through Nikos's neighborhood. The new route connects the square with the hospital. The stop is near his house. Nikos hopes he will now get to work more easily.",
      question: 'What does the new route connect?',
      options: ['The square and the hospital', 'The airport and the port', 'The school and the beach'],
      correct: 0,
      explanation: 'Η πλατεία is the square and το νοσοκομείο is the hospital.',
    },
  },
  {
    id: 'weather',
    title: 'Weather and plans',
    description: 'When a change in the weather changes the plan.',
    vocab: [
      { id: 'weather-word', greek: 'ο καιρός', english: 'weather', example: 'Ο καιρός είναι καλός σήμερα. — The weather is good today.' },
      { id: 'rain', greek: 'η βροχή', english: 'rain', example: 'Η βροχή αρχίζει το απόγευμα. — The rain starts in the afternoon.' },
      { id: 'plan', greek: 'το σχέδιο', english: 'plan', example: 'Έχουμε ένα διαφορετικό σχέδιο. — We have a different plan.' },
    ],
    grammar: {
      id: 'because',
      title: 'Giving a reason with επειδή',
      text: "Επειδή means 'because' and introduces the reason something happens.",
      example: "Μένουμε μέσα επειδή βρέχει. — We're staying inside because it's raining.",
      question: 'Which word introduces the reason in the example?',
      options: ['μέσα', 'επειδή', 'μένουμε'],
      correct: 1,
      explanation: "Επειδή means 'because' and introduces the reason.",
    },
    reading: {
      title: 'Μια αλλαγή στα σχέδια',
      passage:
        'Η Άννα και ο αδελφός της θέλουν να πάνε μια βόλτα. Όμως ο καιρός αλλάζει και αρχίζει η βροχή. Αποφασίζουν να μείνουν στο σπίτι επειδή δεν έχουν ομπρέλες. Το νέο τους σχέδιο είναι να μαγειρέψουν μαζί.',
      hint: 'Notice επειδή: the words after it explain why they stay home.',
      translation:
        "Anna and her brother want to go for a walk. But the weather changes and the rain begins. They decide to stay home because they don't have umbrellas. Their new plan is to cook together.",
      question: 'Why do they decide to stay home?',
      options: ['They have to work', "They don't have umbrellas", 'They are waiting for a bus'],
      correct: 1,
      explanation: "Δεν έχουν ομπρέλες means they don't have umbrellas.",
    },
  },
  {
    id: 'food',
    title: 'At the market',
    description: 'Shopping for local food and talking about choices.',
    vocab: [
      { id: 'market', greek: 'η αγορά', english: 'market', example: 'Η αγορά ανοίγει το πρωί. — The market opens in the morning.' },
      { id: 'price', greek: 'η τιμή', english: 'price', example: 'Η τιμή είναι χαμηλή. — The price is low.' },
      { id: 'choose', greek: 'διαλέγω', english: 'I choose', example: 'Διαλέγω φρέσκα φρούτα. — I choose fresh fruit.' },
    ],
    grammar: {
      id: 'thelo-na',
      title: 'Wanting to do something: θέλω να',
      text: 'Use θέλω να before another verb when you want to do something. The following verb changes to match the person and intended action.',
      example: 'Θέλω να αγοράσω φρούτα. — I want to buy fruit.',
      question: 'What does θέλω να αγοράσω mean?',
      options: ['I bought', 'I want to buy', "I don't want"],
      correct: 1,
      explanation: "Θέλω να αγοράσω means 'I want to buy'.",
    },
    reading: {
      title: 'Στη λαϊκή αγορά',
      passage:
        'Το Σάββατο η Ελένη πηγαίνει στη λαϊκή αγορά. Θέλει να αγοράσει λαχανικά για το μεσημεριανό φαγητό. Κοιτάζει την τιμή και διαλέγει ντομάτες και πιπεριές. Στο τέλος μιλά με έναν παραγωγό για τα φρούτα της εποχής.',
      hint: 'Look for θέλει να and what she chooses for lunch.',
      translation:
        'On Saturday Eleni goes to the open-air market. She wants to buy vegetables for lunch. She looks at the price and chooses tomatoes and peppers. At the end she talks with a grower about seasonal fruit.',
      question: 'What vegetables does Eleni choose?',
      options: ['Potatoes and onions', 'Tomatoes and peppers', 'Carrots and beans'],
      correct: 1,
      explanation: 'Ντομάτες και πιπεριές means tomatoes and peppers.',
    },
  },
];

export function lessonFor(day: string): Lesson {
  const n = dayNumber(day);
  return LESSONS[((n % LESSONS.length) + LESSONS.length) % LESSONS.length];
}

/** What a lesson word's review card shows: its meaning, with the Greek half of its example as the hint. */
export function lessonMeaning(word: Lesson['vocab'][number]): Meaning {
  return { answer: word.english, hint: word.example.split(' — ')[0] };
}

/** An ERT News search for a word, without its article so inflected forms still match. */
export function newsSearchUrl(greek: string): string {
  return `https://www.ertnews.gr/?s=${encodeURIComponent(greek.replace(/^(η|ο|το|οι|τα)\s+/i, ''))}`;
}
