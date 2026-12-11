/* The narration script: one source of truth for the video timeline, the teleprompter document and the SRT.
   Each beat lasts `dur` seconds on screen. Lines are sized for about 140 words a minute with room to breathe.
   `who` is the speaker. "all" means the three members together, seen in the group frame. */
const P = {
  lheo:   { name: "Lheo Angelo A. Bola", short: "Lheo", role: "Fullstack Developer", ini: "LB" },
  jaden:  { name: "Jaden Y. Abrera", short: "Jaden", role: "Front-End Developer", ini: "JA" },
  mervin: { name: "Mervin J. Caranto", short: "Mervin", role: "Back-End Developer", ini: "MC" },
};
/* the three parts the announcement asks for */
const CHAPTERS = [
  { n: "01", title: "Introduction" },
  { n: "02", title: "System demonstration" },
  { n: "03", title: "Technical explanation" },
];
/* sections: speaker turns. beats: what is said and shown. `frame`: "group" (one big frame, all three) or "circle" (the speaker). */
const SECTIONS = [
  { id: "open", ch: 0, who: null, frame: "none", beats: [
    { id: "open", dur: 5, text: "", show: "Music only. UPA logo." },
  ]},
  { id: "hello", ch: 0, who: "lheo", frame: "group", beats: [
    { id: "hello", dur: 13, show: "Group frame: the three of us together. Project title on the left.",
      text: "Good day, panelists! We are Group UPA from IT2A, and this is our final project for IT105, Website Conversion. Before anything else, let us introduce ourselves." },
  ]},
  { id: "selfL", ch: 0, who: "lheo", frame: "group", beats: [
    { id: "selfL", dur: 5, show: "Group frame, name tag: Lheo", text: "I'm Lheo Angelo Bola, our fullstack developer." },
  ]},
  { id: "selfJ", ch: 0, who: "jaden", frame: "group", beats: [
    { id: "selfJ", dur: 5, show: "Group frame, name tag: Jaden", text: "I'm Jaden Abrera, the front-end developer." },
  ]},
  { id: "selfM", ch: 0, who: "mervin", frame: "group", beats: [
    { id: "selfM", dur: 5, show: "Group frame, name tag: Mervin", text: "And I'm Mervin Caranto, our back-end developer." },
  ]},
  { id: "intro", ch: 0, who: "lheo", frame: "circle", beats: [
    { id: "problem", dur: 15, show: "The problem: rentals scattered across posts and signs",
      text: "So, why UPA? In Daet, rentals are posted all over Facebook groups, group chats and paper signs. Most posts don't give the exact place or the price, so renters end up visiting house after house." },
    { id: "oldapp", dur: 17, show: "Our midterm Android app",
      text: "For our midterm, we made UPA as an Android app. Renters could browse rooms near their campus, save them, see them on a map and schedule a viewing. This time, our job was to turn that app into a website." },
    { id: "overview", dur: 21, show: "Overview of the website",
      text: "The website does everything the app did, and more. Our main emerging technology is UPA AI. It searches the way you talk, answers questions and even writes listings. We also added 3D tours you can walk inside, with AR. Mervin will start with UPA AI." },
  ]},
  { id: "ai", ch: 1, who: "mervin", frame: "circle", sub: "UPA AI", beats: [
    { id: "aisearch", dur: 16, show: "AI search: typing a Taglish sentence",
      text: "Thanks, Lheo. Let's start with UPA AI, our main emerging technology. On the Rent page, you can type what you want in your own words, even in Taglish. I'll type: malapit sa UCN, may aircon, below 5k." },
    { id: "aisearch2", dur: 14, show: "AI search: the sentence becomes filters",
      text: "UPA AI reads that and turns it into filters: near campus, with aircon, up to five thousand pesos. If nothing matches, it widens the search and tells you what it changed." },
    { id: "chat", dur: 24, show: "UPA AI assistant answering live",
      text: "Next is the assistant. It's in the top menu, and the Ask UPA AI button is on every page. I'll ask for a furnished studio near La Consolacion under seven thousand. The reply comes in live, and it only suggests real listings from our site, as cards I can open." },
    { id: "chat2", dur: 12, show: "UPA AI answering a renting question",
      text: "You can also ask about renting in general. I asked how much deposit is normal in Daet. It explains, then reminds you to visit the place before paying." },
    { id: "aiwrite", dur: 15, show: "Write with UPA AI in the add listing form",
      text: "UPA AI helps owners too. In the add listing form, Write with UPA AI drafts the description from the details the owner already filled in. They can still edit it before posting." },
  ]},
  { id: "discover", ch: 1, who: "jaden", frame: "circle", sub: "Discover & 3D tours", beats: [
    { id: "home", dur: 18, show: "Home page, hero search with suggestions",
      text: "Thanks, Mervin. Now I'll show how renters look around. This is the home page. The search box takes a barangay, a school, a street or a whole sentence, and it suggests matches while you type." },
    { id: "home2", dur: 10, show: "Categories, newest listings, areas",
      text: "Below, you can browse by property type, see the newest listings, and check the starting rent in each barangay." },
    { id: "rent", dur: 23, show: "Rent a property: cards, map pins, filters",
      text: "This is the Rent a Property page. Every listing shows up as a card and as a price pin on our map. I can filter by type, price, bedrooms and barangay, and the Filters menu adds things like Wi-Fi, aircon and 3D tour. The cards and the map update right away." },
    { id: "brgy", dur: 11, show: "Barangay picker: Bagasbas highlighted",
      text: "With the barangay picker, I'll choose Bagasbas. The map zooms in, outlines it in green, and only the places in Bagasbas stay." },
    { id: "map", dur: 18, show: "Map page",
      text: "The Map page shows every rental in Daet at once, with the UCN campus marked. We drew this map ourselves from OpenStreetMap data, so it works even offline. Pins close together group up, and clicking a group zooms in." },
    { id: "listing", dur: 19, show: "Listing details and price check",
      text: "Let's open a listing. It has photos, the important details, amenities, house rules and nearby places. The price check compares the rent with similar places in Daet, so you'll know if it's a good deal or a bit high." },
    { id: "save", dur: 9, show: "Save with the heart, share link",
      text: "Tap the heart to save it, and every listing has its own link you can share." },
    { id: "tour", dur: 22, show: "Walk-inside 3D tour",
      text: "Now, the 3D tour. Listings with a 3D badge let you walk inside the place. I can move with the joystick or the W, A, S, D keys, and drag to look around. The small map in the corner shows where I'm standing." },
    { id: "tour2", dur: 15, show: "Room buttons, Dollhouse view, true-to-scale size",
      text: "The room buttons take me straight to the bed, the kitchen or the bathroom. Dollhouse view shows the whole layout from above, and the size is true to scale." },
    { id: "ar", dur: 19, show: "AR: View in your space (phone)",
      text: "On a phone, View in your space opens augmented reality. I point the camera at the floor, tap to place the room, and it shows up at real size, so I can walk around it. It works in Chrome on Android and Safari on iPhone." },
    { id: "pages", dur: 11, show: "How it works, For owners, Help",
      text: "There's also a How it works guide with a safety checklist, a page for owners, and a Help page with FAQs you can search." },
    { id: "responsive", dur: 11, show: "Dark mode and phone layout",
      text: "And the whole site has a dark mode and fits phones, tablets and laptops. Back to you, Mervin." },
  ]},
  { id: "owners", ch: 1, who: "mervin", frame: "circle", sub: "Accounts, booking & owners", beats: [
    { id: "account", dur: 18, show: "Sign-in, validation, demo accounts",
      text: "Thanks, Jaden. To save places, message owners or book a viewing, you need an account. Errors show right under the field, passwords are checked for strength, and new accounts get a six-digit code. I'll use the renter demo account." },
    { id: "book", dur: 15, show: "Booking a viewing",
      text: "To book a viewing, I pick a date on our calendar. It only shows half-hour slots inside the owner's viewing hours. Then I choose a time and a purpose, and send the request." },
    { id: "chatowner", dur: 14, show: "Messaging the owner, unread badge, My viewings",
      text: "On the Message owner tab, I tap a quick question: is this still available? The reply comes into the same chat, unread messages show at the top, and my requests are listed in My viewings." },
    { id: "landlord", dur: 13, show: "Landlord dashboard",
      text: "Now the owner's side. The dashboard shows their listings, inquiries and viewing requests, and a viewing can be confirmed or declined in one click." },
    { id: "addlisting", dur: 20, show: "Add listing: map pin, 3D scan, 360° photo",
      text: "To add a listing, the owner fills in the details and drops a pin on the map, and the barangay fills in by itself. They can attach a 3D scan from a free phone app like Polycam, or a 360 photo. Then, publish." },
    { id: "manage", dur: 11, show: "Mark as rented, delete (each with a confirmation)",
      text: "Listings can be edited, marked as rented or deleted, and each of these asks for confirmation first." },
  ]},
  { id: "tech", ch: 2, who: "lheo", frame: "circle", beats: [
    { id: "convert", dur: 25, show: "Android to web: screens mapped",
      text: "Thanks, Mervin. Now, how we converted the app. Our Android app was written in Kotlin with XML layouts. We listed all 21 of its screens and matched each one to a web page or panel. Activities became HTML pages, the bottom navigation became a top menu, and the Kotlin code was rewritten in JavaScript." },
    { id: "convert2", dur: 13, show: "Android parts replaced by web parts",
      text: "Data saved in SharedPreferences moved to the browser's local storage and IndexedDB. Android-only parts, like the date picker and the osmdroid map, we rebuilt for the web." },
    { id: "stack", dur: 16, show: "Technologies used",
      text: "We used HTML, CSS and plain JavaScript, with no framework. Three.js runs the walk-inside 3D tours, model-viewer handles AR, the Web Crypto API hashes passwords, and OpenStreetMap data draws our map." },
    { id: "system", dur: 16, show: "How the system works",
      text: "Here's how it fits together. The pages load from our server. Accounts, listings, messages and viewings are saved in the browser, 3D scans and 360 photos in IndexedDB, and only AI requests go through the server." },
    { id: "deploy", dur: 13, show: "Server and deployment",
      text: "That server is a small Node.js app on Render. It passes AI requests along and keeps the API keys hidden. Every push to GitHub redeploys the site." },
  ]},
  { id: "under", ch: 2, who: "mervin", frame: "circle", beats: [
    { id: "aiflow", dur: 19, show: "How UPA AI works",
      text: "For UPA AI, the server sends the renter's message and the current listings to GPT-OSS 120B on Groq. If it hits the free limit, a backup model takes over, then Gemini or OpenRouter. And if no AI can be reached, a built-in offline engine still answers." },
    { id: "testing", dur: 12, show: "Testing summary",
      text: "We tested every feature with automated Playwright tests at seven screen sizes, from 320 to 1920 pixels, in light and dark mode, and all of them passed." },
  ]},
  { id: "close", ch: 2, who: "all", frame: "group", beats: [
    { id: "outro", dur: 12, show: "Group frame again. Thank you.",
      text: "Lheo: And that's UPA, Rent a Property in Daet, now on the web. All three: Thank you, and God bless!" },
  ]},
];
/* timecodes */
let t = 0;
const BEATS = [];
for (const s of SECTIONS) for (const b of s.beats) { b.a = t; b.b = t + b.dur; b.who = s.who; b.ch = s.ch; b.sec = s.id; b.frame = s.frame; b.sub = s.sub; BEATS.push(b); t += b.dur; }
const TOTAL = t;
const chapters = CHAPTERS.map((c, i) => { const bs = BEATS.filter(b => b.ch === i); return { ...c, a: bs[0].a * 1000, b: bs[bs.length - 1].b * 1000 }; });
const beat = id => BEATS.find(b => b.id === id);
module.exports = { P, CHAPTERS, SECTIONS, BEATS, TOTAL, chapters, beat };
if (require.main === module) {
  const mm = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
  const per = {};
  for (const b of BEATS) {
    const w = b.text ? b.text.replace(/^(Lheo|All three):\s*/g, "").split(/\s+/).length : 0;
    if (b.who) per[b.who] = (per[b.who] || 0) + b.dur;
    console.log(`${mm(b.a).padStart(5)}-${mm(b.b).padEnd(5)} ${String(b.who || "-").padEnd(7)} ${b.id.padEnd(11)} ${String(w).padStart(3)}w ${b.dur}s  ${(w / b.dur * 60).toFixed(0)} wpm`);
  }
  console.log("TOTAL", mm(TOTAL), TOTAL, "s", per);
}
