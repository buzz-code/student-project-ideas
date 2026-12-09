// The chart's place names, inks and island characters.
// Each domain of docs/TAXONOMY.md is an island. A domain that is not listed here
// still gets an island: its name is made from the domain label and its ink from a hash.

// Print inks of an old survey chart: a light wash for the land, a deep tone for the coast.
export const INKS = {
  verdigris: ['#9cc2ad', '#2f6b57'],
  ochre: ['#e6c375', '#8a6418'],
  terracotta: ['#e3a487', '#8e3f24'],
  madder: ['#e3abae', '#8a3a48'],
  slate: ['#aebfd3', '#3b5675'],
  olive: ['#c6c987', '#5c6224'],
  umber: ['#d1b08f', '#6b4a2c'],
  teal: ['#8fc6c4', '#1f6466'],
  heather: ['#cbb3c2', '#5e4458'],
  lichen: ['#b4cc98', '#46622c'],
  rust: ['#e7ad6c', '#8a4b16'],
  stone: ['#cdc8b5', '#59553f'],
};

// relief: the marks printed on the land. landmark: the chart symbol near the coast.
export const PLACES = {
  'small-business': { name: 'מפרץ הדוכנים', relief: 'stipple', landmark: 'anchor' },
  'education': { name: 'אי הגיר', relief: 'hills', landmark: 'tower' },
  'legal-civic': { name: 'כף הסעיפים', relief: 'peaks', landmark: 'beacon' },
  'nonprofit-volunteering': { name: 'מפרץ הנדבה', relief: 'forest', landmark: 'lighthouse' },
  'logistics-supply': { name: 'נמל המשטחים', relief: 'fields', landmark: 'crane' },
  'events-scheduling': { name: 'אי התאריכים', relief: 'dunes', landmark: 'tower' },
  'workplace-hr': { name: 'מזח המשמרות', relief: 'stipple', landmark: 'anchor' },
  'productivity': { name: 'אי הרשימות', relief: 'fields', landmark: 'beacon' },
  'government-data': { name: 'מגדלור הנתונים', relief: 'hills', landmark: 'lighthouse' },
  'developer-tools': { name: 'מספנת הקוד', relief: 'fields', landmark: 'crane' },
  'community-neighborhood': { name: 'אי החצרות', relief: 'forest', landmark: 'windmill' },
  'maps-geo': { name: 'אי קווי הגובה', relief: 'hills', landmark: 'observatory' },
  'food-cooking': { name: 'מפרץ הסירים', relief: 'stipple', landmark: 'windmill' },
  'science-lab': { name: 'אי המבחנות', relief: 'peaks', landmark: 'observatory' },
  'real-estate-housing': { name: 'חוף הדירות', relief: 'fields', landmark: 'tower' },
  'accessibility': { name: 'אי הרמפות', relief: 'dunes', landmark: 'lighthouse' },
  'agriculture-gardening': { name: 'אי הערוגות', relief: 'fields', landmark: 'windmill' },
  'language-linguistics': { name: 'אי הניבים', relief: 'marsh', landmark: 'tower' },
  'elderly-care': { name: 'חוף הספסלים', relief: 'forest', landmark: 'lighthouse' },
  'retail-ecommerce': { name: 'אי המדפים', relief: 'stipple', landmark: 'anchor' },
  'transport-mobility': { name: 'אי התחנות', relief: 'dunes', landmark: 'beacon' },
  'personal-finance': { name: 'אי הקופה הקטנה', relief: 'hills', landmark: 'tower' },
  'communication': { name: 'כף ההודעות', relief: 'dunes', landmark: 'beacon' },
  'history-heritage': { name: 'תל השכבות', relief: 'hills', landmark: 'tower' },
  'kids-learning': { name: 'אי הקוביות', relief: 'fields', landmark: 'windmill' },
  'emergency-preparedness': { name: 'כף הכוננות', relief: 'peaks', landmark: 'lighthouse' },
  'cybersecurity': { name: 'אי המנעולים', relief: 'peaks', landmark: 'tower' },
  'environment-energy': { name: 'אי הטורבינות', relief: 'dunes', landmark: 'windmill' },
  'pets-animals': { name: 'אי הזנבות', relief: 'forest', landmark: 'anchor' },
  'writing-reading': { name: 'אי הטיוטות', relief: 'marsh', landmark: 'beacon' },
  'travel-tourism': { name: 'חוף התרמילים', relief: 'peaks', landmark: 'lighthouse' },
  'ai-tools': { name: 'אי המודלים', relief: 'stipple', landmark: 'observatory' },
  'art-design-crafts': { name: 'אי המכחולים', relief: 'marsh', landmark: 'windmill' },
  'math': { name: 'אי הראשוניים', relief: 'stipple', landmark: 'observatory' },
  'family-home': { name: 'חוף המקרר', relief: 'hills', landmark: 'anchor' },
  'data-journalism': { name: 'כף הגרפים', relief: 'fields', landmark: 'beacon' },
  'health-habits': { name: 'אי המעיינות', relief: 'marsh', landmark: 'lighthouse' },
  'games-puzzles-educational': { name: 'אי החידות', relief: 'dunes', landmark: 'tower' },
};

const RELIEFS = ['stipple', 'hills', 'peaks', 'forest', 'fields', 'dunes', 'marsh'];
const LANDMARKS = ['anchor', 'tower', 'beacon', 'lighthouse', 'crane', 'windmill', 'observatory'];

export function placeFor(domain, domainLabel, hash) {
  const p = PLACES[domain];
  if (p) return p;
  return { name: `אי ${domainLabel}`, relief: RELIEFS[hash % RELIEFS.length], landmark: LANDMARKS[hash % LANDMARKS.length] };
}

// Hebrew letters for the chart's grid columns, read from right to left.
export const COLS = 'אבגדהוזחטיכלמנסעפצקרשת';
