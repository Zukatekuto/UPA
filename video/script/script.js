/* The narration script: one source of truth for the video timeline, the teleprompter document and the SRT.
   Each beat lasts `dur` seconds on screen. Lines are sized for about 140 words a minute with room to breathe. */
const P = {
  lheo:   { name: "Lheo Angelo A. Bola", short: "Lheo", role: "Fullstack Developer", ini: "LB" },
  jaden:  { name: "Jaden Y. Abrera", short: "Jaden", role: "Front-End Developer", ini: "JA" },
  mervin: { name: "Mervin J. Caranto", short: "Mervin", role: "Back-End Developer", ini: "MC" },
};
const CHAPTERS = [
  { n: "01", title: "Introduction" },
  { n: "02", title: "Demo · Discover" },
  { n: "03", title: "Demo · UPA AI & tools" },
  { n: "04", title: "Technical explanation" },
];
/* sections: speaker turns. beats: what is said and shown. */
const SECTIONS = [
  { id: "open", ch: 0, who: null, beats: [
    { id: "open", dur: 6, text: "", show: "Music only. UPA logo and tagline." },
  ]},
  { id: "intro", ch: 0, who: "lheo", beats: [
    { id: "title", dur: 18, show: "Project title card",
      text: "Good day, panelists! We are Group UPA from IT2A, and this is our IT105 final project: UPA, Rent a Property in Daet, the web version of our midterm Android app, a rental listing and inquiry system for landlords and renters." },
    { id: "members", dur: 10, show: "Members and roles",
      text: "I'm Lheo Angelo Bola, our fullstack developer. With me are Jaden Abrera, our front-end developer, and Mervin Caranto, our back-end developer." },
    { id: "problem", dur: 18, show: "The problem",
      text: "Finding a rental in Daet is harder than it should be. Listings are scattered across Facebook groups, group chats and paper signs. Most posts don't show the exact location or a fair price, so renters waste trips visiting place after place." },
    { id: "solution", dur: 26, show: "The solution and intended users",
      text: "UPA puts every rental in one website. Renters can search the way they talk, see each place on a map of Daet, take a 3D tour, message the owner and book a viewing. Owners get a free dashboard for their listings. It's made for students, workers, families, business owners and landlords. Jaden will show you how it works." },
  ]},
  { id: "discover", ch: 1, who: "jaden", beats: [
    { id: "home", dur: 19, show: "Home page, hero search with suggestions",
      text: "Thanks, Lheo. This is the UPA home page. The headline types the kind of place you can rent, and the search box accepts a barangay, a school, a street or a full sentence. As I type, it suggests matching barangays, schools and listings." },
    { id: "home2", dur: 10, show: "Categories, newest listings, areas",
      text: "Below, renters can browse by property type, see the newest listings, and explore Daet by area, with the starting rent of each barangay." },
    { id: "rent", dur: 24, show: "Rent a property: cards, map pins, filters",
      text: "This is the Rent a Property page. Every listing appears as a card and as a price pin on our map of Daet. I can filter by type, price, bedrooms and barangay, and the Filters menu adds features like Wi-Fi, aircon and 3D tour. Every change updates the cards and the map at once." },
    { id: "brgy", dur: 11, show: "Barangay picker: Bagasbas highlighted",
      text: "With the barangay picker, I'll choose Bagasbas. The map zooms in and highlights its boundary in green, and only the places in Bagasbas remain." },
    { id: "map", dur: 19, show: "Map page",
      text: "The Map page shows every rental in Daet in one view, grouped by barangay, with the UNC campus highlighted. We drew this map ourselves from OpenStreetMap data, so it even works offline. Nearby pins group together, and clicking a group zooms in." },
    { id: "listing", dur: 20, show: "Listing details and price check",
      text: "Let's open a listing. Each one has a photo gallery, the key facts, amenities, house rules and nearby places. The price check compares the rent with similar places in Daet and tells you if it's a good deal, a fair price or above typical." },
    { id: "save", dur: 11, show: "Save with the heart, share link",
      text: "Renters can save a place with the heart button, and every listing has its own link, so it can be shared or bookmarked." },
    { id: "tour", dur: 18, show: "3D tour",
      text: "Now, our first emerging technology: 3D tours. Listings with a 3D badge open a true-to-scale model of the place. I can turn it, zoom in and see its real size, so renters from other towns can check the layout before travelling." },
    { id: "ar", dur: 19, show: "AR: View in your space (phone)",
      text: "On a phone, the View in your space button starts augmented reality. AR places the room at real size where you're standing, so you can walk around it before you visit. It works with Chrome on Android and Safari on iPhone." },
    { id: "pages", dur: 13, show: "How it works, For owners, Help",
      text: "The site also has a How it works guide with a safety checklist, a For owners page, and a Help page with searchable FAQs and a contact form." },
    { id: "responsive", dur: 13, show: "Dark mode and phone layout",
      text: "Finally, the whole site has a light and a dark theme, and every page adapts to phones, tablets and desktops. Mervin will now show you UPA AI." },
  ]},
  { id: "ai", ch: 2, who: "mervin", beats: [
    { id: "aisearch", dur: 15, show: "AI search: typing a Taglish sentence",
      text: "Thank you, Jaden. Our second emerging technology is artificial intelligence. With AI search, renters type the way they talk. Let me type in Taglish: malapit sa UNC, may aircon, below 5k." },
    { id: "aisearch2", dur: 15, show: "AI search: filters set as chips",
      text: "UPA AI turns the sentence into filters: near campus, aircon, and under five thousand pesos, shown as chips. If nothing matches, it loosens the search and tells you what it changed." },
    { id: "chat", dur: 25, show: "UPA AI assistant answering live",
      text: "Next is the UPA AI assistant, open from the top menu or the Ask UPA AI button on every page. I'll ask for a furnished studio near La Consolacion under seven thousand. The answer streams in live from GPT-OSS 120B, a free open-weight model, and it recommends only real listings, as cards I can open." },
    { id: "chat2", dur: 12, show: "UPA AI answering a renting question",
      text: "It also answers renting questions. When I ask how much deposit is normal in Daet, it explains it and reminds renters to visit before paying." },
    { id: "account", dur: 18, show: "Sign-in, validation, demo accounts",
      text: "To save places, message owners or book viewings, users sign in. Errors appear right under the field that needs fixing, passwords are checked for strength, and new accounts are verified with a six-digit code. I'll use the renter demo account." },
    { id: "book", dur: 15, show: "Booking a viewing",
      text: "To book a viewing, I pick a date from our custom calendar. It only offers half-hour slots within the owner's viewing hours. I choose a time and a purpose, then send the request." },
    { id: "chatowner", dur: 14, show: "Messaging the owner, unread badge, My viewings",
      text: "On the Message owner tab, I tap a quick question: is this still available? The owner's reply arrives in the same chat, unread messages show in the top bar, and my requests are tracked in My viewings." },
    { id: "landlord", dur: 13, show: "Landlord dashboard",
      text: "Now the landlord side. The dashboard shows the owner's listings, inquiries and viewing requests, and a viewing can be confirmed or declined in one click." },
    { id: "addlisting", dur: 21, show: "Add listing: map pin, Write with UPA AI, 3D scan",
      text: "To add a listing, the owner pins the place on the map, and the barangay fills in by itself. Write with UPA AI drafts the description from the details, and the owner can attach a 3D scan from a free phone app like Polycam. Then, publish." },
    { id: "manage", dur: 12, show: "Edit, mark as rented, delete (each with a confirmation)",
      text: "Owners can edit a listing, mark it as rented, or delete it. Each of these asks for a confirmation first, so nothing is changed by mistake." },
  ]},
  { id: "tech", ch: 3, who: "lheo", beats: [
    { id: "convert", dur: 24, show: "Android to web: screens mapped",
      text: "Thanks, Mervin. Now, how we converted the app. Our midterm project was a native Android app in Kotlin with XML layouts. We listed its 21 screens and mapped each one to a web page or panel. Activities became HTML pages, the bottom navigation became a top menu, and the Kotlin logic was rewritten in JavaScript." },
    { id: "convert2", dur: 13, show: "Android parts replaced by web parts",
      text: "Data in SharedPreferences moved to the browser's local storage and IndexedDB, and Android-only parts like the date picker and the osmdroid map were rebuilt for the web." },
    { id: "stack", dur: 15, show: "Technologies used",
      text: "The site uses HTML, CSS and plain JavaScript, with no front-end framework. Google's model-viewer powers the 3D tours and AR, the Web Crypto API hashes passwords, and OpenStreetMap data draws our map." },
    { id: "system", dur: 16, show: "How the system works",
      text: "Here's how the system works. The pages load from our server. Accounts, listings, messages and viewings are saved in the browser's storage, uploaded 3D scans in IndexedDB, and only AI questions travel through the server." },
    { id: "deploy", dur: 14, show: "Server and deployment",
      text: "That small Node.js server runs on Render and relays AI requests to Groq, so the API key stays secret on the server. Every push to GitHub redeploys the site automatically." },
  ]},
  { id: "under", ch: 3, who: "mervin", beats: [
    { id: "aiflow", dur: 19, show: "How UPA AI works",
      text: "Under the hood, UPA AI sends the renter's message and the current listings to GPT-OSS 120B through Groq. If a model reaches its free limit, Qwen answers instead, and if the AI can't be reached, a built-in offline engine keeps the site working." },
    { id: "testing", dur: 12, show: "Testing summary",
      text: "We tested every feature with automated Playwright tests at seven screen sizes, from 320 to 1920 pixels, in light and dark mode, and every automated test passed." },
  ]},
  { id: "close", ch: 3, who: "lheo", beats: [
    { id: "outro", dur: 12, show: "Thank you",
      text: "That's UPA: Rent a Property in Daet. One website to search, ask, tour and rent. Thank you for watching, and God bless!" },
  ]},
];
/* timecodes */
let t = 0;
const BEATS = [];
for (const s of SECTIONS) for (const b of s.beats) { b.a = t; b.b = t + b.dur; b.who = s.who; b.ch = s.ch; b.sec = s.id; BEATS.push(b); t += b.dur; }
const TOTAL = t;
const chapters = CHAPTERS.map((c, i) => { const bs = BEATS.filter(b => b.ch === i); return { ...c, a: bs[0].a * 1000, b: bs[bs.length - 1].b * 1000 }; });
const beat = id => BEATS.find(b => b.id === id);
module.exports = { P, CHAPTERS, SECTIONS, BEATS, TOTAL, chapters, beat };
if (require.main === module) {
  const mm = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
  const per = {};
  for (const b of BEATS) {
    const w = b.text ? b.text.split(/\s+/).length : 0;
    if (b.who) per[b.who] = (per[b.who] || 0) + b.dur;
    console.log(`${mm(b.a).padStart(5)}-${mm(b.b).padEnd(5)} ${String(b.who || "-").padEnd(7)} ${b.id.padEnd(11)} ${String(w).padStart(3)}w ${b.dur}s  ${(w / b.dur * 60).toFixed(0)} wpm`);
  }
  console.log("TOTAL", mm(TOTAL), TOTAL, "s", per);
}
