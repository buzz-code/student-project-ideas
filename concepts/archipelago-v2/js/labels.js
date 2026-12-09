// Hebrew display names for the taxonomy values in docs/TAXONOMY.md.
// A value without an entry is shown as is, so a new taxonomy value never breaks the site.

export const DOMAINS = {
  'education': 'חינוך והשכלה',
  'accessibility': 'נגישות',
  'health-habits': 'הרגלי בריאות',
  'personal-finance': 'כלכלת הבית',
  'small-business': 'עסקים קטנים',
  'nonprofit-volunteering': 'עמותות והתנדבות',
  'community-neighborhood': 'קהילה ושכונה',
  'family-home': 'משפחה ובית',
  'food-cooking': 'אוכל ובישול',
  'environment-energy': 'סביבה ואנרגיה',
  'transport-mobility': 'תחבורה וניידות',
  'maps-geo': 'מפות וגאוגרפיה',
  'travel-tourism': 'טיולים ותיירות',
  'agriculture-gardening': 'חקלאות וגינון',
  'science-lab': 'מדע ומעבדה',
  'math': 'מתמטיקה',
  'language-linguistics': 'שפה ובלשנות',
  'writing-reading': 'כתיבה וקריאה',
  'history-heritage': 'היסטוריה ומורשת',
  'art-design-crafts': 'אמנות, עיצוב ומלאכה',
  'productivity': 'פרודוקטיביות',
  'workplace-hr': 'מקום העבודה',
  'logistics-supply': 'לוגיסטיקה ואספקה',
  'retail-ecommerce': 'קמעונאות ומסחר מקוון',
  'real-estate-housing': 'דיור ונדל״ן',
  'legal-civic': 'משפט ואזרחות',
  'government-data': 'נתוני ממשל',
  'emergency-preparedness': 'היערכות לחירום',
  'pets-animals': 'חיות מחמד ובעלי חיים',
  'developer-tools': 'כלים למפתחים',
  'data-journalism': 'עיתונות נתונים',
  'cybersecurity': 'אבטחת מידע',
  'ai-tools': 'כלי בינה מלאכותית',
  'games-puzzles-educational': 'משחקים וחידות לימודיים',
  'kids-learning': 'למידה לילדים',
  'elderly-care': 'הגיל השלישי',
  'events-scheduling': 'אירועים ותיאום זמנים',
  'communication': 'תקשורת בין אנשים',
};

export const AREAS = {
  'frontend-ui': 'ממשק משתמש',
  'backend-api': 'צד שרת ו-API',
  'databases': 'מסדי נתונים',
  'algorithms': 'אלגוריתמים',
  'data-viz': 'הצגת נתונים',
  'data-engineering': 'הנדסת נתונים',
  'machine-learning': 'למידת מכונה',
  'nlp': 'עיבוד שפה טבעית',
  'computer-vision': 'ראייה ממוחשבת',
  'security': 'אבטחה',
  'devops-ci': 'DevOps ו-CI',
  'testing-quality': 'בדיקות ואיכות',
  'compilers-languages': 'מהדרים ושפות תכנות',
  'distributed-realtime': 'מערכות מבוזרות וזמן אמת',
  'graphics-simulation': 'גרפיקה וסימולציה',
  'mobile': 'מובייל',
  'cli-tools': 'כלי שורת פקודה',
  'browser-extensions': 'תוספים לדפדפן',
  'automation-bots': 'אוטומציה ובוטים',
  'accessibility-a11y': 'הנגשת תוכנה',
  'hci-ux': 'חוויית משתמש',
  'performance': 'ביצועים',
  'geospatial': 'מידע מרחבי',
  'audio-signal': 'שמע ועיבוד אותות',
  'optimization': 'אופטימיזציה',
  'crypto-math': 'מתמטיקה של הצפנה',
  'embedded-simulated': 'אמולציה של מערכות משובצות',
};

export const PLATFORMS = {
  'web-app': 'אפליקציית רשת',
  'mobile-web/PWA': 'מובייל ו-PWA',
  'desktop': 'תוכנת שולחן עבודה',
  'cli': 'שורת פקודה',
  'browser-extension': 'תוסף לדפדפן',
  'api-service': 'שירות API',
  'chatbot': 'צ׳אטבוט',
  'library-sdk': 'ספרייה או SDK',
  'vscode-extension': 'תוסף ל-VS Code',
  'data-notebook': 'מחברת נתונים',
  'static-site': 'אתר סטטי',
};

export const SIZES = { S: 'עד שבוע', M: 'עד שבועיים', L: 'עד חודש' };
export const LEVELS = { beginner: 'מתחילים', intermediate: 'ביניים', advanced: 'מתקדמים' };
export const TEAMS = { 1: 'לבד', 2: 'זוג', 3: 'שלישייה', 4: 'רביעייה' };
export const FRAMES = { phone: 'טלפון', desktop: 'מחשב', terminal: 'מסוף' };

export const label = (map, key) => map[key] || String(key);
