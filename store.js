/* ============================================================
   store.js — data model, seed listings, localStorage persistence
   ============================================================ */

const ReuniteStore = (() => {
  const STORAGE_KEY = "reunite.items.v1";
  const CATEGORIES = [
    "Water Bottles",
    "Electronics",
    "Accessories",
    "Documents",
    "Bags",
    "Clothing",
    "Books & Stationery",
    "Keys",
    "Toys",
    "Other",
  ];

  /* ---------- Item illustration artwork (SVG data URIs) ----------
     Used for seeded sample items and as category placeholders.
     Drawn in the app palette so the board looks like a real,
     curated product instead of grey lorem boxes.                  */
  const PALETTE = {
    bg1: "#f2efe8", bg2: "#e9e4d8", green: "#2f5d43", greenLight: "#5b8a6d",
    amber: "#c2762a", amberLight: "#e0a35e", ink: "#26241f", soft: "#8d887a",
    white: "#faf8f4", rust: "#a0442f", blue: "#5a7188", red: "#b3452f",
  };

  function svg(payload) {
    const body = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
        <rect width="640" height="400" fill="${PALETTE.bg1}"/>
        <circle cx="530" cy="70" r="150" fill="${PALETTE.bg2}" opacity="0.7"/>
        <circle cx="90" cy="360" r="120" fill="${PALETTE.bg2}" opacity="0.6"/>
        ${payload}
      </svg>`;
    return "data:image/svg+xml," + encodeURIComponent(body);
  }

  const ART = {
    bottle: svg(`
      <g transform="translate(250 70)">
        <rect x="18" y="0" width="44" height="16" rx="7" fill="${PALETTE.blue}"/>
        <path d="M0 40 h80 v230 a26 26 0 0 1 -26 26 h-28 a26 26 0 0 1 -26 -26 z" fill="${PALETTE.blue}"/>
        <rect x="0" y="86" width="80" height="66" fill="#4a5c70"/>
        <path d="M8 158 h64 v20 h-64 z" fill="${PALETTE.white}" opacity="0.85"/>
        <circle cx="40" cy="300" r="6" fill="${PALETTE.white}" opacity="0.6"/>
      </g>`),
    keys: svg(`
      <g transform="translate(250 90)">
        <circle cx="200" cy="70" r="52" fill="none" stroke="${PALETTE.ink}" stroke-width="18"/>
        <circle cx="200" cy="70" r="10" fill="${PALETTE.amber}"/>
        <rect x="30" y="105" width="150" height="16" rx="8" fill="${PALETTE.ink}" transform="rotate(-32 30 105)"/>
        <rect x="95" y="60" width="130" height="15" rx="7" fill="${PALETTE.ink}" transform="rotate(-32 95 60)"/>
        <circle cx="105" cy="46" r="20" fill="${PALETTE.red}"/>
      </g>`),
    earbuds: svg(`
      <g transform="translate(255 110)">
        <rect x="0" y="0" width="130" height="86" rx="20" fill="${PALETTE.white}" stroke="${PALETTE.ink}" stroke-width="5"/>
        <rect x="14" y="16" width="102" height="54" rx="14" fill="${PALETTE.bg2}"/>
        <circle cx="34" cy="43" r="11" fill="${PALETTE.ink}"/>
        <circle cx="96" cy="43" r="11" fill="${PALETTE.ink}"/>
        <path d="M40 86 q4 60 -14 90" fill="none" stroke="${PALETTE.ink}" stroke-width="8" stroke-linecap="round"/>
        <path d="M90 86 q-4 60 14 90" fill="none" stroke="${PALETTE.ink}" stroke-width="8" stroke-linecap="round"/>
      </g>`),
    backpack: svg(`
      <g transform="translate(235 80)">
        <rect x="10" y="30" width="170" height="230" rx="26" fill="${PALETTE.green}"/>
        <rect x="30" y="120" width="130" height="90" rx="14" fill="${PALETTE.ink}" opacity="0.9"/>
        <rect x="58" y="152" width="74" height="26" rx="8" fill="${PALETTE.amber}"/>
        <path d="M50 30 q45 -34 90 0" fill="none" stroke="${PALETTE.green}" stroke-width="16" stroke-linecap="round"/>
      </g>`),
    notebook: svg(`
      <g transform="translate(245 85)">
        <rect x="0" y="0" width="150" height="220" rx="10" fill="${PALETTE.white}" stroke="${PALETTE.ink}" stroke-width="5"/>
        <rect x="0" y="0" width="26" height="220" fill="${PALETTE.green}"/>
        <circle cx="13" cy="30" r="5" fill="${PALETTE.white}"/>
        <circle cx="13" cy="70" r="5" fill="${PALETTE.white}"/>
        <circle cx="13" cy="110" r="5" fill="${PALETTE.white}"/>
        <line x1="45" y1="45" x2="130" y2="45" stroke="${PALETTE.soft}" stroke-width="5" stroke-linecap="round"/>
        <line x1="45" y1="80" x2="125" y2="80" stroke="${PALETTE.soft}" stroke-width="5" stroke-linecap="round"/>
        <line x1="45" y1="115" x2="130" y2="115" stroke="${PALETTE.soft}" stroke-width="5" stroke-linecap="round"/>
      </g>`),
    wallet: svg(`
      <g transform="translate(245 115)">
        <rect x="0" y="0" width="160" height="110" rx="14" fill="${PALETTE.rust}"/>
        <rect x="0" y="0" width="160" height="34" rx="14" fill="#8a3a28"/>
        <rect x="110" y="38" width="42" height="40" rx="6" fill="${PALETTE.amber}"/>
        <rect x="20" y="46" width="70" height="8" rx="4" fill="${PALETTE.white}" opacity="0.6"/>
      </g>`),
    watch: svg(`
      <g transform="translate(285 70)">
        <rect x="-18" y="0" width="36" height="70" rx="10" fill="${PALETTE.greenLight}"/>
        <rect x="-18" y="190" width="36" height="70" rx="10" fill="${PALETTE.greenLight}"/>
        <circle cx="0" cy="130" r="60" fill="${PALETTE.white}" stroke="${PALETTE.ink}" stroke-width="7"/>
        <circle cx="0" cy="130" r="48" fill="${PALETTE.bg2}"/>
        <line x1="0" y1="130" x2="0" y2="98" stroke="${PALETTE.ink}" stroke-width="6" stroke-linecap="round"/>
        <line x1="0" y1="130" x2="26" y2="142" stroke="${PALETTE.ink}" stroke-width="4" stroke-linecap="round"/>
      </g>`),
    umbrella: svg(`
      <g transform="translate(320 60)">
        <path d="M-130 130 a130 130 0 0 1 260 0 q-43 -14 -65 12 q-32 -26 -65 -12 q-32 -26 -65 0 q-32 -26 -65 -12 z" fill="${PALETTE.red}"/>
        <line x1="0" y1="0" x2="0" y2="150" stroke="${PALETTE.ink}" stroke-width="7" stroke-linecap="round"/>
        <path d="M0 150 q30 40 -18 52" fill="none" stroke="${PALETTE.ink}" stroke-width="7" stroke-linecap="round"/>
      </g>`),
    toy: svg(`
      <g transform="translate(255 100)">
        <circle cx="60" cy="70" r="30" fill="${PALETTE.amberLight}"/>
        <circle cx="46" cy="64" r="5" fill="${PALETTE.ink}"/>
        <circle cx="74" cy="64" r="5" fill="${PALETTE.ink}"/>
        <ellipse cx="60" cy="82" rx="7" ry="5" fill="${PALETTE.white}"/>
        <path d="M-10 100 q70 -26 140 0 l14 90 q-84 20 -168 0 z" fill="${PALETTE.amber}"/>
        <circle cx="20" cy="118" r="12" fill="${PALETTE.white}" opacity="0.85"/>
      </g>`),
    calculator: svg(`
      <g transform="translate(255 70)">
        <rect x="0" y="0" width="130" height="250" rx="16" fill="${PALETTE.ink}"/>
        <rect x="14" y="16" width="102" height="46" rx="6" fill="${PALETTE.greenLight}"/>
        <g fill="${PALETTE.bg2}">
          <rect x="14" y="76" width="22" height="20" rx="5"/><rect x="44" y="76" width="22" height="20" rx="5"/><rect x="74" y="76" width="22" height="20" rx="5"/>
          <rect x="14" y="104" width="22" height="20" rx="5"/><rect x="44" y="104" width="22" height="20" rx="5"/><rect x="74" y="104" width="22" height="20" rx="5"/>
          <rect x="14" y="132" width="22" height="20" rx="5"/><rect x="44" y="132" width="22" height="20" rx="5"/><rect x="74" y="132" width="22" height="20" rx="5"/>
        </g>
        <rect x="14" y="160" width="52" height="20" rx="5" fill="${PALETTE.amber}"/>
      </g>`),
    glasses: svg(`
      <g transform="translate(235 150)">
        <circle cx="45" cy="45" r="42" fill="none" stroke="${PALETTE.ink}" stroke-width="8"/>
        <circle cx="165" cy="45" r="42" fill="none" stroke="${PALETTE.ink}" stroke-width="8"/>
        <path d="M87 45 q18 -26 36 0" fill="none" stroke="${PALETTE.ink}" stroke-width="8" stroke-linecap="round"/>
        <line x1="3" y1="42" x2="-35" y2="30" stroke="${PALETTE.ink}" stroke-width="8" stroke-linecap="round"/>
        <line x1="207" y1="42" x2="245" y2="30" stroke="${PALETTE.ink}" stroke-width="8" stroke-linecap="round"/>
        <circle cx="45" cy="45" r="30" fill="${PALETTE.bg2}" opacity="0.6"/>
        <circle cx="165" cy="45" r="30" fill="${PALETTE.bg2}" opacity="0.6"/>
      </g>`),
    idcard: svg(`
      <g transform="translate(225 120)">
        <rect x="0" y="0" width="200" height="130" rx="12" fill="${PALETTE.white}" stroke="${PALETTE.ink}" stroke-width="5"/>
        <rect x="14" y="14" width="52" height="52" rx="10" fill="${PALETTE.blue}"/>
        <rect x="78" y="22" width="96" height="12" rx="6" fill="${PALETTE.bg2}"/>
        <rect x="78" y="44" width="72" height="10" rx="5" fill="${PALETTE.bg2}"/>
        <rect x="14" y="80" width="172" height="8" rx="4" fill="${PALETTE.bg2}"/>
        <rect x="14" y="98" width="140" height="8" rx="4" fill="${PALETTE.bg2}"/>
        <rect x="14" y="0" width="14" height="130" fill="${PALETTE.green}"/>
      </g>`),
    jacket: svg(`
      <g transform="translate(245 65)">
        <path d="M70 0 l-38 22 -32 210 h40 l12 -70 v0 h90 l12 70 h40 l-32 -210 z" fill="${PALETTE.blue}"/>
        <path d="M70 0 l-10 6 v14 q10 -6 20 0 v-14 z" fill="${PALETTE.bg2}"/>
        <rect x="64" y="60" width="12" height="24" rx="4" fill="${PALETTE.white}" opacity="0.7"/>
        <rect x="64" y="110" width="12" height="24" rx="4" fill="${PALETTE.white}" opacity="0.7"/>
        <rect x="64" y="160" width="12" height="24" rx="4" fill="${PALETTE.white}" opacity="0.7"/>
      </g>`),
  };

  const ART_BY_CATEGORY = {
    "Water Bottles": "bottle",
    "Electronics": "earbuds",
    "Accessories": "glasses",
    "Documents": "idcard",
    "Bags": "backpack",
    "Clothing": "jacket",
    "Books & Stationery": "notebook",
    "Keys": "keys",
    "Toys": "toy",
    "Other": "wallet",
  };

  function artFor(category) {
    return ART[ART_BY_CATEGORY[category] || "wallet"];
  }

  /* ---------- Seed listings ----------
     Sample data is flagged `sample: true` so it renders with a
     dashed "Sample" chip and can be told apart from real posts. */
  function daysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  }

  function seedItems() {
    const S = [
      {
        type: "found", name: "Blue Milton Water Bottle", category: "Water Bottles",
        location: "School Canteen, Ground Floor", date: daysAgo(2),
        description: "Steel bottle with a blue body, a small dent near the base, and a sticker of a cartoon rocket on the lid. Found on a canteen table after lunch break.",
        photo: ART.bottle,
      },
      {
        type: "lost", name: "Blue Water Bottle", category: "Water Bottles",
        location: "Canteen / Assembly Area", date: daysAgo(3),
        description: "My blue steel water bottle. It has a rocket sticker on it and my name written in marker under the cap. Missing since Tuesday lunch.",
        photo: null,
      },
      {
        type: "found", name: "House Keys with Red Keychain", category: "Keys",
        location: "Society Park, Block C Entrance", date: daysAgo(1),
        description: "Bunch of four keys on a red fabric keychain. One key looks like a main gate key. Found on the bench near the children's play area.",
        photo: ART.keys,
      },
      {
        type: "lost", name: "Notebook with Brown Cover", category: "Books & Stationery",
        location: "Class 8-B Desk", date: daysAgo(5),
        description: "A brown hardcover Class 8 science notebook. Has my name, Aarav Mehta, on the first page and class notes for the whole term inside.",
        photo: ART.notebook,
      },
      {
        type: "found", name: "Titan Wrist Watch", category: "Accessories",
        location: "Basketball Court", date: daysAgo(4),
        description: "Silver wrist watch with a brown leather strap, lying near the water cooler beside the basketball court. Working condition, time was 20 minutes slow.",
        photo: ART.watch,
      },
      {
        type: "lost", name: "Black Earbuds Case", category: "Electronics",
        location: "Library Reading Hall", date: daysAgo(1),
        description: "Small black wireless earbuds case. Left bud has a tiny scratch. I think I left it on the study desk next to the window in the reading hall.",
        photo: ART.earbuds,
      },
      {
        type: "found", name: "Maths Calculator FX-82", category: "Books & Stationery",
        location: "Exam Hall 2", date: daysAgo(6),
        description: "Scientific calculator found under a chair in Exam Hall 2 after the board exam. Has a name written in pen on the back sticker but it is smudged.",
        photo: ART.calculator,
      },
      {
        type: "lost", name: "Grey School Bag with Green Zips", category: "Bags",
        location: "School Bus, Route 7", date: daysAgo(3),
        description: "Grey school bag with green zips and a small dinosaur keychain hanging from the side. It has my Class 6 textbooks, a pencil pouch and a steel tiffin box inside. Left it on the bus seat.",
        photo: ART.backpack,
      },
      {
        type: "found", name: "Grey School Backpack", category: "Bags",
        location: "Bus Stop near Main Gate", date: daysAgo(3),
        description: "Grey backpack with green zips, left leaning against the bus stop pole. Contains textbooks, a lunch box, and a pencil pouch. No ID card inside.",
        photo: ART.backpack,
      },
      {
        type: "lost", name: "Brown Leather Wallet", category: "Accessories",
        location: "Society Grocery Store", date: daysAgo(2),
        description: "Small brown leather wallet. Contains my bus pass, an ATM card, and a photo of my grandparents. Lost somewhere between the store and Block A lift.",
        photo: ART.wallet,
      },
      {
        type: "found", name: "Teddy Bear (Small, Beige)", category: "Toys",
        location: "Society Lift Lobby, Block A", date: daysAgo(4),
        description: "A small beige teddy bear wearing a tiny knitted green scarf, sitting in the corner of the Block A lift lobby. Slightly dusty, no name tag.",
        photo: ART.toy,
      },
      {
        type: "lost", name: "Red Umbrella", category: "Accessories",
        location: "Outside Library Entrance", date: daysAgo(8),
        description: "Plain red folding umbrella, handle has a small crack. I left it in the umbrella stand outside the library entrance on the rainy day last week.",
        photo: ART.umbrella,
      },
      {
        type: "found", name: "Prescription Glasses (Black Frame)", category: "Accessories",
        location: "Computer Lab", date: daysAgo(2),
        description: "Black rectangular prescription glasses with a thin frame, found on the keyboard shelf in the computer lab. In a dark blue folding case.",
        photo: ART.glasses,
      },
    ];

    const now = Date.now();
    return S.map((s, i) => ({
      id: "seed-" + (i + 1),
      ...s,
      sample: true,
      status: "active",
      claims: [],
      createdAt: now - (i + 1) * 3600 * 1000 * 7,
    }));
  }

  // Seed claims so the Claim Requests page demonstrates the flow.
  function seedClaims(items) {
    const bottle = items.find((i) => i.name === "Blue Milton Water Bottle");
    const notebook = items.find((i) => i.name === "Notebook with Brown Cover");
    const wallet = items.find((i) => i.name === "Brown Leather Wallet");
    if (bottle) bottle.claims = [{
      id: "claim-seed-1", kind: "mine", name: "Aarav Mehta",
      contact: "aarav.m@example.com", message: "It is mine. There is a rocket sticker on the lid and my name is written in black marker on the inside of the cap.",
      createdAt: Date.now() - 26 * 3600 * 1000,
    }];
    if (notebook) notebook.claims = [{
      id: "claim-seed-2", kind: "found-this", name: "Mrs. Kulkarni (Librarian)",
      contact: "+91 98xxxxxx21", message: "I think I have seen this notebook in the lost property drawer near the library counter. I can hand it to the class teacher.",
      createdAt: Date.now() - 20 * 3600 * 1000,
    }];
    if (wallet) {
      wallet.status = "returned";
      wallet.returnedAt = Date.now() - 6 * 3600 * 1000;
      wallet.claims = [{
        id: "claim-seed-3", kind: "found-this", name: "N. Farooq (Flat 402)",
        contact: "+91 98xxxxxx43", message: "I found a brown leather wallet near the Block A lift and left it with the society office. It had a bus pass with a photo inside.",
        createdAt: Date.now() - 30 * 3600 * 1000,
      }];
    }
    return items;
  }

  /* ---------- Persistence ---------- */
  function load() {
    let items;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      items = raw ? JSON.parse(raw) : null;
    } catch {
      items = null;
    }
    if (!Array.isArray(items) || !items.length) {
      items = seedClaims(seedItems());
      save(items);
    }
    return items;
  }

  function save(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn("Reunite: could not persist to localStorage", e);
    }
  }

  /* ---------- Public API ---------- */
  let items = load();

  function getAll() { return items; }
  function getActive() { return items.filter((i) => i.status === "active"); }
  function getReturned() { return items.filter((i) => i.status === "returned"); }
  function getById(id) { return items.find((i) => i.id === id) || null; }

  function addItem(data) {
    const item = {
      id: "u-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      type: data.type,
      name: data.name,
      category: data.category,
      location: data.location,
      date: data.date,
      description: data.description,
      photo: data.photo || null,
      sample: false,
      status: "active",
      claims: [],
      createdAt: Date.now(),
    };
    items.unshift(item);
    save(items);
    return item;
  }

  function addClaim(itemId, claim) {
    const item = getById(itemId);
    if (!item) return null;
    const entry = {
      id: "c-" + Date.now().toString(36),
      kind: claim.kind, // "mine" (owner claiming a found item) | "found-this" (finder responding to a lost item)
      name: claim.name,
      contact: claim.contact,
      message: claim.message,
      createdAt: Date.now(),
    };
    item.claims.push(entry);
    save(items);
    return entry;
  }

  function markReturned(itemId) {
    const item = getById(itemId);
    if (!item) return false;
    item.status = "returned";
    item.returnedAt = Date.now();
    save(items);
    return true;
  }

  function removeClaim(itemId, claimId) {
    const item = getById(itemId);
    if (!item) return false;
    const before = item.claims.length;
    item.claims = item.claims.filter((c) => c.id !== claimId);
    save(items);
    return item.claims.length < before;
  }

  return {
    CATEGORIES, ART, artFor,
    getAll, getActive, getReturned, getById,
    addItem, addClaim, markReturned, removeClaim,
  };
})();
