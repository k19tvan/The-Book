import type {
  AppSettings,
  Book,
  Bookmark,
  Chapter,
  Collection,
  Flashcard,
  Highlight,
  ReadingSession,
} from "@/types";
import { daysAgoDateString } from "@/lib/utils";

function makeChapter(
  id: string,
  index: number,
  title: string,
  subtitle: string | undefined,
  paragraphs: string[]
): Chapter {
  const wordCount = paragraphs.reduce(
    (sum, p) => sum + p.trim().split(/\s+/).filter(Boolean).length,
    0
  );
  return { id, index, title, subtitle, paragraphs, wordCount };
}

function makeBook(
  data: Omit<Book, "totalWords">
): Book {
  const totalWords = data.chapters.reduce((sum, ch) => sum + ch.wordCount, 0);
  return { ...data, totalWords };
}

const nowIso = new Date().toISOString();
const hoursAgo = (h: number) =>
  new Date(Date.now() - h * 3600 * 1000).toISOString();
const daysAgoIso = (d: number) =>
  new Date(Date.now() - d * 86400 * 1000).toISOString();

export const DEFAULT_SETTINGS: AppSettings = {
  id: "app-settings",
  appTheme: "light",
  reader: {
    theme: "light",
    mode: "paginated",
    fontFamily: "literata",
    fontSize: 19,
    lineHeight: 1.78,
    marginWidth: "medium",
    bilingualEnabled: false,
    bilingualLayout: "side-by-side",
    bilingualTargetLang: "vi",
    bionicReading: false,
    splitRatio: "50-50",
  },
  dailyGoalMinutes: 30,
  aiEndpoint: "https://api.openai.com/v1",
  aiApiKey: "",
  aiModel: "gpt-4o-mini",
  defaultTranslateLanguage: "Vietnamese",
  spoilerFreeDefault: true,
  supabaseUrl: "",
  supabaseAnonKey: "",
};

export const SAMPLE_COLLECTIONS: Collection[] = [
  {
    id: "col-philosophy",
    name: "Philosophy & Stoicism",
    description: "Enduring reflections on attention, equanimity, and deliberate living.",
    color: "#657A68",
    createdAt: daysAgoIso(30),
  },
  {
    id: "col-thinking",
    name: "Mental Models & Craft",
    description: "Frameworks for clear judgment, systems thinking, and deep work.",
    color: "#8B6F52",
    createdAt: daysAgoIso(25),
  },
  {
    id: "col-science",
    name: "Natural History & Science",
    description: "Foundational works on observation, adaptation, and emergence.",
    color: "#5C7488",
    createdAt: daysAgoIso(20),
  },
];

export const SAMPLE_BOOKS: Book[] = [
  makeBook({
    id: "book-meditations",
    title: "Meditations",
    subtitle: "Private Notes to Himself",
    author: "Marcus Aurelius",
    year: "c. 175 CE",
    description:
      "Written by candlelight on the northern frontier, the Roman emperor's personal notebook remains one of the clearest guides to inner stillness, perspective, and moral discipline.",
    format: "sample",
    coverStyle: {
      background: "#313B33",
      accent: "#C8B88A",
      textColor: "#F6F3EC",
      pattern: "arch",
    },
    collections: ["col-philosophy"],
    addedAt: daysAgoIso(18),
    lastReadAt: hoursAgo(3),
    progress: {
      chapterIndex: 1,
      paragraphIndex: 2,
      pageIndex: 0,
      scrollPercent: 0.36,
      percentComplete: 42,
      updatedAt: hoursAgo(3),
      timeSpentSeconds: 3120,
    },
    chapters: [
      makeChapter(
        "med-ch-1",
        0,
        "Book I — The Citadel Within",
        "On attention, perception, and what lies within our power",
        [
          "Begin the morning by saying to yourself: I shall meet with the busybody, the ungrateful, arrogant, deceitful, envious, unsocial. All these things happen to them by reason of their ignorance of what is good and evil. But I, who have seen the nature of the good that it is beautiful, and of the bad that it is ugly, cannot be injured by any of them.",
          "Men seek retreats for themselves, houses in the country, sea-shores, and mountains; and you too are wont to desire such things very much. But this is altogether a mark of the most common sort of men, for it is in your power whenever you shall choose to retire into yourself. Nowhere either with more quiet or more freedom from trouble does a man retire than into his own soul.",
          "You have power over your mind — not outside events. Realize this, and you will find strength. External things cannot touch the soul, not in the least degree; nor have they admission to the soul, nor can they turn or move it. The soul turns and moves itself alone, and whatever judgments it may think proper to make, such it makes for itself the things which present themselves to it.",
          "Remember that the ruling faculty becomes invincible when collected in itself it is satisfied with itself, if it does nothing which it does not choose to do, even if its position is unreasonable. Therefore the mind which is free from passions is a citadel, for man has nothing more secure to which he can fly for refuge and for the future be inexpugnable.",
          "Take away your opinion, and then there is taken away the complaint, 'I have been harmed.' Take away the complaint, 'I have been harmed,' and the harm is taken away. Make it your habit to examine every impression that enters your awareness, stripping it down to its bare constituents, free from the varnish of anxious narrative.",
          "How much trouble he avoids who does not look to see what his neighbor says or does or thinks, but only to what he does himself, that it may be just and pure. Look not round at the depraved morals of others, but run straight along the line without deviating from it."
        ]
      ),
      makeChapter(
        "med-ch-2",
        1,
        "Book II — On Impermanence and Time",
        "Seeing the river of change with quiet lucidity",
        [
          "Time is a sort of river of passing events, and strong is its current; no sooner is a thing brought to sight than it is swept by and another takes its place, and this too will be swept away. Observe always that everything is the result of a change, and get used to thinking that there is nothing Nature loves so well as to change existing forms and to make new ones like them.",
          "You could leave life right now. Let that determine what you do and say and think. Do not act as if you were going to live ten thousand years. Death hangs over you. While you live, while it is in your power, be good. Notice how fleeting are both the one who remembers and the thing remembered.",
          "Think of the whole universe of matter, of which you have a very small portion; and of whole time, of which a short and indivisible interval has been assigned to you; and of that which is fixed by destiny, and how small a part of it you are. When you view human affairs from above — gatherings, armies, farms, weddings, births, deaths — you begin to see their proper scale.",
          "The happiness of your life depends upon the quality of your thoughts: therefore, guard accordingly, and take care that you entertain no notions unsuitable to virtue and reasonable nature. What we dwell upon repeatedly dyes the character of our mind, just as cloth absorbs the pigment in which it is steeped.",
          "Let no act be done without a purpose, nor otherwise than according to the perfect principles of art. Concentrate every minute like a Roman — like a human being — on doing what is in front of you with precise and genuine seriousness, tenderly, willingly, with justice. And on freeing yourself from all other distractions."
        ]
      ),
      makeChapter(
        "med-ch-3",
        2,
        "Book III — Duty and the Common Good",
        "We are made for cooperation, not friction",
        [
          "At dawn, when you have trouble getting out of bed, tell yourself: I have to go to work — as a human being. What do I have to complain of, if I am going to do what I was born for, the things I was brought into the world to do? Or is this what I was created for — to huddle under the blankets and stay warm?",
          "We are made for cooperation, like feet, like hands, like the rows of the upper and lower teeth. To act against one another then is contrary to nature; and it is acting against one another to be vexed and to turn away. What is not good for the beehive cannot be good for the bee.",
          "Waste no more time arguing about what a good person should be. Be one. When you have done a good act and another has received it, why do you still look for a third thing besides these, as fools do — either to have the reputation of having done a good act, or to obtain a return? A vine produces grapes and seeks nothing more once it has borne its proper fruit.",
          "Adapt yourself to the things among which your lot has been cast, and love sincerely the fellow creatures with whom destiny has ordained that you shall live. Whenever a person has done you wrong, immediately consider with what opinion about good or evil they did it. For when you have seen this, you will pity them, and will neither wonder nor be angry."
        ]
      ),
      makeChapter(
        "med-ch-4",
        3,
        "Book IV — Stillness Amid Action",
        "The impediment to action advances action",
        [
          "The mind adapts and converts to its own purposes the obstacle to our acting. The impediment to action advances action. What stands in the way becomes the way. A blazing fire makes flame and brightness out of everything that is thrown into it.",
          "Be like the promontory against which the waves continually break, but it stands firm and tames the fury of the water around it. 'It is my bad luck that this has happened to me.' No, say rather: 'It is my good luck that, although this has happened to me, I can bear it without pain, neither crushed by the present nor fearing the future.'",
          "Very little is needed to make a happy life; it is all within yourself, in your way of thinking. Perform every action in life as if it were the last, laying aside all carelessness and passionate aversion from the commands of reason, and all hypocrisy, and self-love, and discontent with the portion which has been given to you.",
          "Look within. Within is the fountain of good, and it will ever bubble up, if you will ever dig. Keep yourself simple, good, pure, serious, free from affectation, a friend of justice, kind, affectionate, strenuous in all proper acts. Life is short; there is only one harvest of earthly existence: a righteous disposition and social acts."
        ]
      ),
    ],
  }),

  makeBook({
    id: "book-clear-thinking",
    title: "The Art of Clear Thinking",
    subtitle: "Field Notes on Mental Models & Quiet Judgment",
    author: "Elena Vance",
    year: "2024",
    description:
      "A concise modern handbook on reasoning from first principles, spotting second-order effects, and building a personal latticework of durable knowledge.",
    format: "sample",
    coverStyle: {
      background: "#E8E1D3",
      accent: "#657A68",
      textColor: "#292824",
      pattern: "linen",
    },
    collections: ["col-thinking"],
    addedAt: daysAgoIso(12),
    lastReadAt: hoursAgo(22),
    progress: {
      chapterIndex: 2,
      paragraphIndex: 1,
      pageIndex: 0,
      scrollPercent: 0.65,
      percentComplete: 68,
      updatedAt: hoursAgo(22),
      timeSpentSeconds: 2640,
    },
    chapters: [
      makeChapter(
        "ct-ch-1",
        0,
        "Chapter 1 — First Principles & Inversion",
        "Breaking inherited assumptions down to bedrock",
        [
          "Most everyday reasoning operates by analogy. We observe what peers, institutions, or previous generations did, make a slight adjustment, and proceed. Reasoning by analogy saves cognitive energy, which is why our brains default to it — yet it quietly inherits every hidden flaw of the template it copies.",
          "First-principles thinking reverses that habit. Instead of asking 'What is everyone else doing?', you decompose a problem down to its irreducible truths — the physical constraints, economic realities, or human behaviors that remain true even when conventions change — and rebuild an answer upward from there.",
          "Alongside first principles stands inversion, the method championed by mathematician Carl Jacobi: 'Invert, always invert.' Rather than only asking how to achieve a brilliant outcome, ask what would guarantee failure, mediocrity, or fragility. Eliminating foolish errors is often far more reliable than chasing rare strokes of genius.",
          "Consider how inversion reshapes daily attention. Most people ask, 'How can I become extraordinarily productive?' Invert the question: 'What reliably destroys my focus?' Immediately the culprits become unmistakable — fragmented notifications, poorly defined priorities, sleep debt, and saying yes to obligations that lack conviction. Removing friction outperforms forcing willpower.",
          "Clear thinking rarely looks theatrical. It looks like patience: refusing to accept a tidy slogan until you can trace its load-bearing beams. When you practice both decomposition and inversion, complex problems shrink into tractable decisions."
        ]
      ),
      makeChapter(
        "ct-ch-2",
        1,
        "Chapter 2 — Second-Order Consequences",
        "Looking past the immediate applause to the echoes that follow",
        [
          "First-order thinking is fast, tempting, and obvious: it asks only, 'What happens immediately if I pull this lever?' Second-order thinking slows down and asks, 'And then what?' Because complex systems adapt, push back, and re-equilibrate, the immediate outcome is frequently the opposite of the eventual outcome.",
          "A classic illustration appears in software teams that skip maintenance to hit a short-term release date. The first-order consequence looks like velocity — features ship a week earlier. The second-order consequence arrives two quarters later: brittle abstractions slow every subsequent change, morale erodes, and the team spends twice the time it originally saved.",
          "The same pattern governs personal habits and reading itself. Skimming fifty summaries creates the first-order illusion of erudition. Yet without pausing to wrestle with a primary text, synthesize ideas in your own words, and test them against experience, the second-order result is intellectual amnesia — a head crowded with half-remembered slogans.",
          "To cultivate second-order foresight, trace decisions across three horizons: ten minutes, ten months, and ten years. Notice where incentives point once people adapt to a new rule. Almost every durable advantage in craft, investing, and relationships comes from tolerating modest short-term discomfort in exchange for compounding long-term clarity."
        ]
      ),
      makeChapter(
        "ct-ch-3",
        2,
        "Chapter 3 — The Map Is Not the Territory",
        "Knowing when your model stops resembling reality",
        [
          "Every framework, metric, and mental model is a map: a deliberate simplification that omits detail so we can navigate faster. Without maps, reality would overwhelm us with noise. The danger begins the moment we confuse the tidy lines on paper with the living terrain beneath our boots.",
          "Alfred Korzybski coined the aphorism 'the map is not the territory' to warn against mistaking symbols for the realities they represent. A spreadsheet capturing customer retention is not the customers' lived experience; a biography is not the person; a summary of a book is not the book.",
          "Good thinkers hold their maps lightly. They ask three diagnostic questions whenever a model feels overly neat: What was left out to make this legible? Under what edge conditions does this approximation break down? And when did I last walk the territory myself to verify that the map is still current?",
          "In an era saturated with dashboards and instant commentary, direct observation becomes a quiet superpower. Reading primary sources slowly, talking directly to the people affected by a design, and testing an idea in a small prototype all serve the same purpose: keeping your map tethered to reality."
        ]
      ),
      makeChapter(
        "ct-ch-4",
        3,
        "Chapter 4 — Compounding Knowledge",
        "Turning passive highlights into an interconnected latticework",
        [
          "Collecting highlights without revisiting them is like buying seeds and leaving them in a drawer. Passive reading feels virtuous in the moment, yet memory decays along a steep forgetting curve unless an idea is actively retrieved, questioned, and linked to what you already understand.",
          "Charlie Munger described deep understanding as a 'latticework of mental models.' Isolated facts slip away easily because they have nothing to hook onto. When you connect a Stoic insight about attention to a systems-thinking insight about feedback loops, both ideas reinforce each other and become available at the exact moment a real decision demands them.",
          "Three lightweight rituals turn reading into compounding knowledge. First, annotate in your own voice — even a single sentence explaining why a passage surprised you forces genuine comprehension. Second, revisit key notes through spaced repetition so important concepts migrate from short-term fascination to intuition. Third, look deliberately for bridges across disciplines.",
          "Over years, a curated personal notebook becomes more than an archive: it becomes an externalized thinking partner, revealing how your judgment has matured and letting past insights illuminate present dilemmas."
        ]
      ),
    ],
  }),

  makeBook({
    id: "book-origin",
    title: "On the Origin of Species",
    subtitle: "Selected Chapters on Adaptation & Natural Selection",
    author: "Charles Darwin",
    year: "1859",
    description:
      "Darwin's patient, lyrical synthesis of twenty years of natural observation—revealing how small variations accumulate across deep time into boundless forms most beautiful.",
    format: "sample",
    coverStyle: {
      background: "#3D4F5C",
      accent: "#D9C7A3",
      textColor: "#F5F2EB",
      pattern: "botanical",
    },
    collections: ["col-science"],
    addedAt: daysAgoIso(22),
    lastReadAt: daysAgoIso(3),
    progress: {
      chapterIndex: 0,
      paragraphIndex: 3,
      pageIndex: 0,
      scrollPercent: 0.24,
      percentComplete: 24,
      updatedAt: daysAgoIso(3),
      timeSpentSeconds: 1440,
    },
    chapters: [
      makeChapter(
        "orig-ch-1",
        0,
        "Chapter I — Variation Under Domestication",
        "The quiet power of cumulative selection",
        [
          "When we look to the individuals of the same variety or sub-variety of our older cultivated plants and animals, one of the first points which strikes us is that they generally differ much more from each other than do the individuals of any one species or variety in a state of nature.",
          "The key is man's power of accumulative selection: nature gives successive variations; man adds them up in certain directions useful to him. In this sense he may be said to make for himself useful breeds. The great power of this principle of selection is not hypothetical; eminent breeders have modified the forms of flocks and pigeons within a single human lifetime.",
          "Not one man in a thousand has accuracy of eye and judgment sufficient to become an eminent breeder. If gifted with these qualities, and he studies his subject for years, and devotes his lifetime to it with indomitable perseverance, he will succeed, and may make great improvements; if he wants any of these qualities, he will assuredly fail.",
          "What is most remarkable is unconscious selection: everyone tries to possess and breed from the best individual animals or the sweetest fruits without any intention of altering the breed. Yet over centuries, this steady preference silently transforms varieties far beyond their ancestral form."
        ]
      ),
      makeChapter(
        "orig-ch-2",
        1,
        "Chapter II — Struggle for Existence",
        "The intricate web binding every organism to its neighbors",
        [
          "I should premise that I use the term Struggle for Existence in a large and metaphorical sense, including dependence of one being on another, and including — which is more important — not only the life of the individual, but success in leaving progeny. A plant on the edge of a desert is said to struggle for life against the drought, though more properly it should be said to be dependent on the moisture.",
          "A struggle for existence inevitably follows from the high rate at which all organic beings tend to increase. Every being, which during its natural lifetime produces several eggs or seeds, must suffer destruction during some period of its life, and during some season or occasional year; otherwise, on the principle of geometrical increase, its numbers would quickly become so inordinately great that no country could support the product.",
          "Nothing is easier than to admit in words the truth of the universal struggle for life, or more difficult — at least I have found it so — than constantly to bear this conclusion in mind. We behold the face of nature bright with gladness, we often see superabundance of food; we do not see, or we forget, that the birds which are idly singing round us mostly live on insects or seeds, and are thus constantly destroying life.",
          "Let it be borne in mind how infinitely complex and close-fitting are the mutual relations of all organic beings to each other and to their physical conditions of life. Throw up a handful of feathers, and all must fall to the ground according to definite laws; but how simple is this problem compared to the action and reaction of the innumerable plants and animals which have determined, in the course of centuries, the proportional numbers and kinds of trees now growing on an old hillside."
        ]
      ),
      makeChapter(
        "orig-ch-3",
        2,
        "Chapter III — Natural Selection",
        "Endless forms most beautiful and most wonderful",
        [
          "Can it be thought improbable, seeing that variations useful to man have undoubtedly occurred, that other variations useful in some way to each being in the great and complex battle of life should sometimes occur in the course of thousands of generations? If such do occur, can we doubt that individuals having any advantage, however slight, over others, would have the best chance of surviving and of procreating their kind?",
          "It may be said that natural selection is daily and hourly scrutinising, throughout the world, every variation, even the slightest; rejecting that which is bad, preserving and adding up all that is good; silently and insensibly working, whenever and wherever opportunity offers, at the improvement of each organic being in relation to its organic and inorganic conditions of life.",
          "We see nothing of these slow changes in progress, until the hand of time has marked the long lapse of ages, and then so imperfect is our view into long past geological ages, that we only see that the forms of life are now different from what they formerly were.",
          "There is grandeur in this view of life, with its several powers, having been originally breathed into a few forms or into one; and that, whilst this planet has gone cycling on according to the fixed law of gravity, from so simple a beginning endless forms most beautiful and most wonderful have been, and are being, evolved."
        ]
      ),
    ],
  }),

  makeBook({
    id: "book-walden",
    title: "Walden",
    subtitle: "Life in the Woods — Selected Chapters",
    author: "Henry David Thoreau",
    year: "1854",
    description:
      "An experiment in deliberate simplicity beside a quiet Massachusetts pond, questioning how we spend our days, our attention, and our freedom.",
    format: "sample",
    coverStyle: {
      background: "#6E5A47",
      accent: "#E5D8B9",
      textColor: "#FAF7F0",
      pattern: "minimal",
    },
    collections: ["col-philosophy"],
    addedAt: daysAgoIso(28),
    lastReadAt: daysAgoIso(5),
    progress: {
      chapterIndex: 2,
      paragraphIndex: 3,
      pageIndex: 0,
      scrollPercent: 1,
      percentComplete: 100,
      updatedAt: daysAgoIso(5),
      timeSpentSeconds: 2880,
    },
    chapters: [
      makeChapter(
        "wal-ch-1",
        0,
        "Economy",
        "Measuring the true cost of a life",
        [
          "When I wrote the following pages, or rather the bulk of them, I lived alone, in the woods, a mile from any neighbor, in a house which I had built myself, on the shore of Walden Pond, in Concord, Massachusetts, and earned my living by the labor of my hands only.",
          "The mass of men lead lives of quiet desperation. What is called resignation is confirmed desperation. From the desperate city you go into the desperate country, and have to console yourself with the bravery of minks and muskrats. But it is a characteristic of wisdom not to do desperate things.",
          "The cost of a thing is the amount of what I will call life which is required to be exchanged for it, immediately or in the long run. Most of the luxuries, and many of the so-called comforts of life, are not only not indispensable, but positive hindrances to the elevation of mankind.",
          "To be a philosopher is not merely to have subtle thoughts, nor even to found a school, but so to love wisdom as to live according to its dictates, a life of simplicity, independence, magnanimity, and trust."
        ]
      ),
      makeChapter(
        "wal-ch-2",
        1,
        "Where I Lived, and What I Lived For",
        "Living deliberately and fronting only the essential facts",
        [
          "I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived. I did not wish to live what was not life, living is so dear; nor did I wish to practise resignation, unless it was quite necessary.",
          "I wanted to live deep and suck out all the marrow of life, to live so sturdily and Spartan-like as to put to rout all that was not life, to cut a broad swath and shave close, to drive life into a corner, and reduce it to its lowest terms.",
          "Our life is frittered away by detail. An honest man has hardly need to count more than his ten fingers, or in extreme cases he may add his ten toes, and lump the rest. Simplicity, simplicity, simplicity! I say, let your affairs be as two or three, and not a hundred or a thousand.",
          "Why should we live with such hurry and waste of life? We are determined to be starved before we are hungry. Men say that a stitch in time saves nine, and so they take a thousand stitches to-day to save nine to-morrow. Time is but the stream I go a-fishing in."
        ]
      ),
      makeChapter(
        "wal-ch-3",
        2,
        "Solitude",
        "The quiet companionship of an unhurried mind",
        [
          "This is a delicious evening, when the whole body is one sense, and imbibes delight through every pore. I go and come with a strange liberty in Nature, a part of herself. Sympathy with the fluttering alder and poplar leaves almost takes away my breath; yet, like the lake, my serenity is rippled but not ruffled.",
          "I find it wholesome to be alone the greater part of the time. To be in company, even with the best, is soon wearisome and dissipating. I love to be alone. I never found the companion that was so companionable as solitude.",
          "Society is commonly too cheap. We meet at very short intervals, not having had time to acquire any new value for each other. We meet at meals three times a day, and give each other a new taste of that old musty cheese that we are.",
          "I had three chairs in my house; one for solitude, two for friendship, three for society. The real wealth of solitude is not isolation from humanity, but the spaciousness required to hear one's own honest thoughts before returning to the world."
        ]
      ),
    ],
  }),
];

export const SAMPLE_HIGHLIGHTS: Highlight[] = [
  {
    id: "hl-1",
    bookId: "book-meditations",
    chapterIndex: 0,
    chapterTitle: "Book I — The Citadel Within",
    paragraphIndex: 2,
    startOffset: 0,
    endOffset: 97,
    text: "You have power over your mind — not outside events. Realize this, and you will find strength.",
    note: "Core Stoic boundary: redirect energy from uncontrollable outcomes to deliberate judgment and attention.",
    color: "gold",
    tags: ["stoicism", "attention", "agency"],
    createdAt: daysAgoIso(4),
    updatedAt: daysAgoIso(4),
  },
  {
    id: "hl-2",
    bookId: "book-meditations",
    chapterIndex: 1,
    chapterTitle: "Book II — On Impermanence and Time",
    paragraphIndex: 3,
    startOffset: 170,
    endOffset: 306,
    text: "What we dwell upon repeatedly dyes the character of our mind, just as cloth absorbs the pigment in which it is steeped.",
    note: "Attention is cumulative. Whatever inputs I read and rehearse daily quietly shape my baseline temperament.",
    color: "sage",
    tags: ["attention", "habits", "stoicism"],
    createdAt: hoursAgo(5),
    updatedAt: hoursAgo(5),
  },
  {
    id: "hl-3",
    bookId: "book-clear-thinking",
    chapterIndex: 0,
    chapterTitle: "Chapter 1 — First Principles & Inversion",
    paragraphIndex: 3,
    startOffset: 0,
    endOffset: 165,
    text: "Consider how inversion reshapes daily attention. Most people ask, 'How can I become extraordinarily productive?' Invert the question: 'What reliably destroys my focus?'",
    note: "Removing friction beats forcing willpower. Connects directly to Thoreau's simplicity and Marcus Aurelius guarding his attention.",
    color: "gold",
    tags: ["inversion", "attention", "mental-models"],
    createdAt: daysAgoIso(2),
    updatedAt: daysAgoIso(2),
  },
  {
    id: "hl-4",
    bookId: "book-clear-thinking",
    chapterIndex: 2,
    chapterTitle: "Chapter 3 — The Map Is Not the Territory",
    paragraphIndex: 0,
    startOffset: 0,
    endOffset: 185,
    text: "Every framework, metric, and mental model is a map: a deliberate simplification that omits detail so we can navigate faster.",
    note: "Audit our dashboards and abstractions regularly by checking primary sources directly.",
    color: "sky",
    tags: ["mental-models", "systems", "clarity"],
    createdAt: daysAgoIso(1),
    updatedAt: daysAgoIso(1),
  },
  {
    id: "hl-5",
    bookId: "book-origin",
    chapterIndex: 0,
    chapterTitle: "Chapter I — Variation Under Domestication",
    paragraphIndex: 1,
    startOffset: 0,
    endOffset: 130,
    text: "The key is man's power of accumulative selection: nature gives successive variations; man adds them up in certain directions useful to him.",
    note: "Compounding small directional improvements over time mirrors how knowledge and habits accumulate.",
    color: "sage",
    tags: ["adaptation", "compounding", "systems"],
    createdAt: daysAgoIso(3),
    updatedAt: daysAgoIso(3),
  },
  {
    id: "hl-6",
    bookId: "book-walden",
    chapterIndex: 0,
    chapterTitle: "Economy",
    paragraphIndex: 2,
    startOffset: 0,
    endOffset: 122,
    text: "The cost of a thing is the amount of what I will call life which is required to be exchanged for it, immediately or in the long run.",
    note: "Reframes every purchase and commitment in units of time and attention rather than currency.",
    color: "terracotta",
    tags: ["simplicity", "attention", "time"],
    createdAt: daysAgoIso(6),
    updatedAt: daysAgoIso(6),
  },
];

export const SAMPLE_BOOKMARKS: Bookmark[] = [
  {
    id: "bm-1",
    bookId: "book-meditations",
    chapterIndex: 1,
    chapterTitle: "Book II — On Impermanence and Time",
    paragraphIndex: 0,
    excerpt: "Time is a sort of river of passing events, and strong is its current...",
    label: "River of Time metaphor",
    createdAt: hoursAgo(4),
  },
  {
    id: "bm-2",
    bookId: "book-clear-thinking",
    chapterIndex: 2,
    chapterTitle: "Chapter 3 — The Map Is Not the Territory",
    paragraphIndex: 2,
    excerpt: "Good thinkers hold their maps lightly. They ask three diagnostic questions...",
    label: "Three map diagnostic questions",
    createdAt: daysAgoIso(1),
  },
];

export const SAMPLE_FLASHCARDS: Flashcard[] = [
  {
    id: "fc-1",
    bookId: "book-meditations",
    bookTitle: "Meditations",
    highlightId: "hl-1",
    front: "What is the 'citadel within' according to Marcus Aurelius?",
    back: "The ruling mind collected in itself, free from reactive passions. External events cannot harm the soul unless our own judgment grants them power.",
    context: "Book I — The Citadel Within",
    tags: ["stoicism", "agency"],
    easeFactor: 2.5,
    interval: 1,
    repetitions: 1,
    nextReviewAt: hoursAgo(2), // Due now
    createdAt: daysAgoIso(4),
  },
  {
    id: "fc-2",
    bookId: "book-clear-thinking",
    bookTitle: "The Art of Clear Thinking",
    highlightId: "hl-3",
    front: "How does Jacobi's principle of Inversion help solve hard problems?",
    back: "Instead of only asking how to achieve success, ask what guarantees failure or destroys focus — then systematically eliminate those failure modes.",
    context: "Chapter 1 — First Principles & Inversion",
    tags: ["inversion", "mental-models"],
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewAt: hoursAgo(1), // Due now
    createdAt: daysAgoIso(2),
  },
  {
    id: "fc-3",
    bookId: "book-clear-thinking",
    bookTitle: "The Art of Clear Thinking",
    highlightId: "hl-4",
    front: "What three diagnostic questions keep a mental 'map' tethered to reality?",
    back: "1) What was omitted to make this legible? 2) Under what edge conditions does the approximation break? 3) When did I last observe the territory directly?",
    context: "Chapter 3 — The Map Is Not the Territory",
    tags: ["mental-models", "systems"],
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewAt: nowIso, // Due now
    createdAt: daysAgoIso(1),
  },
  {
    id: "fc-4",
    bookId: "book-walden",
    bookTitle: "Walden",
    highlightId: "hl-6",
    front: "How does Thoreau define the true 'cost' of anything?",
    back: "The amount of life (time, vitality, and attention) required to be exchanged for it, immediately or in the long run.",
    context: "Economy",
    tags: ["simplicity", "time"],
    easeFactor: 2.6,
    interval: 6,
    repetitions: 2,
    nextReviewAt: new Date(Date.now() + 3 * 86400 * 1000).toISOString(),
    lastReviewedAt: daysAgoIso(3),
    createdAt: daysAgoIso(6),
  },
  {
    id: "fc-5",
    bookId: "book-origin",
    bookTitle: "On the Origin of Species",
    highlightId: "hl-5",
    front: "Define 'unconscious selection' as described by Darwin.",
    back: "Gradual modification of a variety over centuries simply because people consistently favor and preserve the best individuals, without any deliberate plan to alter the species.",
    context: "Chapter I — Variation Under Domestication",
    tags: ["adaptation", "science"],
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewAt: hoursAgo(6), // Due now
    createdAt: daysAgoIso(3),
  },
];

// 14 days of realistic reading activity so Statistics and Home feel alive right away
const SESSION_PATTERN: Array<{
  daysAgo: number;
  minutes: number;
  bookId: string;
}> = [
  { daysAgo: 13, minutes: 24, bookId: "book-walden" },
  { daysAgo: 12, minutes: 35, bookId: "book-walden" },
  { daysAgo: 11, minutes: 18, bookId: "book-origin" },
  { daysAgo: 9, minutes: 28, bookId: "book-origin" },
  { daysAgo: 8, minutes: 42, bookId: "book-walden" },
  { daysAgo: 6, minutes: 31, bookId: "book-walden" },
  { daysAgo: 5, minutes: 38, bookId: "book-clear-thinking" },
  { daysAgo: 4, minutes: 27, bookId: "book-meditations" },
  { daysAgo: 3, minutes: 44, bookId: "book-origin" },
  { daysAgo: 2, minutes: 36, bookId: "book-clear-thinking" },
  { daysAgo: 1, minutes: 48, bookId: "book-clear-thinking" },
  { daysAgo: 0, minutes: 22, bookId: "book-meditations" },
];

export const SAMPLE_SESSIONS: ReadingSession[] = SESSION_PATTERN.map(
  (item, idx) => ({
    id: `sess-seed-${idx + 1}`,
    bookId: item.bookId,
    date: daysAgoDateString(item.daysAgo),
    durationSeconds: item.minutes * 60,
    wordsRead: item.minutes * 220,
    startedAt: daysAgoIso(item.daysAgo),
  })
);
