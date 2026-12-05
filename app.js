/* ============================================================
   app.js — routing, rendering, forms, modals, toasts
   ============================================================ */

(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const store = ReuniteStore;

  /* ---------------- Utilities ---------------- */

  function esc(str) {
    return String(str == null ? "" : str)
      .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  function timeAgo(ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " hr ago";
    return Math.floor(s / 86400) + " days ago";
  }

  function toast(message, type) {
    const region = $("#toastRegion");
    const el = document.createElement("div");
    el.className = "toast" + (type ? " " + type : "");
    el.innerHTML =
      (type === "success"
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>') +
      "<span>" + esc(message) + "</span>";
    region.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function photoFor(item) {
    return item.photo || store.artFor(item.category);
  }

  /* ---------------- Icons ---------------- */
  const ICONS = {
    pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    cal: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    tag: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    mail: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    spark: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/></svg>',
    empty: '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    camera: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  };

  /* ---------------- Router ---------------- */

  const app = $("#app");

  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, "") || "home";
    const [path, queryStr] = raw.split("?");
    const params = new URLSearchParams(queryStr || "");
    return { path: path || "home", params };
  }

  let currentPath = "";

  function render() {
    const { path, params } = parseRoute();
    currentPath = path;
    closeMobileNav();
    if (path === "home") renderHome();
    else if (path === "browse") renderBrowse();
    else if (path === "report") renderReport(params.get("type") === "found" ? "found" : "lost");
    else if (path === "returned") renderReturned();
    else if (path === "requests") renderRequests();
    else if (path === "settings") renderSettings();
    else if (path === "item") {
      const item = store.getById(params.get("id"));
      if (item) { renderBrowse(); openItemModal(item.id); } else renderHome();
    } else renderHome();
    updateActiveNav(path);
  }

  function updateActiveNav(path) {
    $$(".nav-links a, .bottom-nav a").forEach((a) => a.classList.remove("active"));
    let match = null;
    if (path === "home")     match = '[data-nav="home"]';
    else if (path === "browse")   match = '[data-nav="browse"]';
    else if (path === "report")   match = '[data-nav="report-' + (parseRoute().params.get("type") === "found" ? "found" : "lost") + '"]';
    else if (path === "returned") match = '[data-nav="returned"]';
    else if (path === "requests") match = '[data-nav="requests"]';
    else if (path === "settings") match = '[data-nav="settings"]';
    if (match) {
      $$( match).forEach((el) => el.classList.add("active"));
    }
    window.scrollTo({ top: 0 });
  }

  window.addEventListener("hashchange", render);

  /* ---------------- Mobile nav ---------------- */

  const navToggle = $("#navToggle");
  const navLinks = $("#navLinks");
  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  function closeMobileNav() {
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  /* ---------------- Shared card partials ---------------- */

  function typeChip(item) {
    return item.status === "returned"
      ? '<span class="chip chip-returned">Returned</span>'
      : item.type === "lost"
        ? '<span class="chip chip-lost">Lost</span>'
        : '<span class="chip chip-found">Found</span>';
  }

  function itemCardHTML(item, opts) {
    opts = opts || {};
    const clickAttr = opts.noClick ? "" : ' data-open-item="' + esc(item.id) + '"';
    const claimCount = (item.claims || []).length;
    return (
      '<button class="item-card"' + clickAttr + (opts.noClick ? " disabled style=\"cursor:default\"" : "") + ' aria-label="' + esc(item.name) + '">' +
        '<img class="item-photo" src="' + esc(photoFor(item)) + '" alt="Photo of ' + esc(item.name) + '" loading="lazy">' +
        '<div class="item-card-body">' +
          '<div class="item-card-top">' + typeChip(item) +
            (item.sample ? '<span class="chip chip-sample" title="This is sample data included with the demo">Sample</span>' : "") +
          "</div>" +
          '<h3 class="item-name">' + esc(item.name) + "</h3>" +
          '<p class="item-desc">' + esc(item.description) + "</p>" +
          '<div class="item-meta">' +
            '<span class="meta-row">' + ICONS.tag + '<span class="meta-strong">' + esc(item.category) + "</span></span>" +
            '<span class="meta-row">' + ICONS.pin + "<span>" + esc(item.location) + "</span></span>" +
            '<span class="meta-row">' + ICONS.cal + "<span>" + esc(formatDate(item.date)) +
              (claimCount && item.status === "active" ? ' &middot; <span class="chip chip-claim-count" style="margin-left:4px">' + claimCount + " request" + (claimCount > 1 ? "s" : "") + "</span>" : "") +
            "</span></span>" +
          "</div>" +
        "</div>" +
      "</button>"
    );
  }

  /* ---------------- Search & filter helpers ---------------- */

  function matchesQuery(item, q) {
    if (!q) return true;
    const hay = (item.name + " " + item.description + " " + item.category + " " + item.location).toLowerCase();
    return q.toLowerCase().split(/\s+/).filter(Boolean).every((word) => hay.includes(word));
  }

  /* ================= HOME ================= */

  function renderHome() {
    const items = store.getActive();
    const lostCount = items.filter((i) => i.type === "lost").length;
    const foundCount = items.filter((i) => i.type === "found").length;
    const returnedCount = store.getReturned().length;
    const matches = ReuniteMatch.findMatches(store.getAll(), { limit: 3 });
    const recent = items.slice(0, 6);

    app.innerHTML =
      /* ---- HERO: split panel ---- */
      '<section class="hero" aria-label="Welcome">' +
        '<div class="hero-left">' +
          '<div>' +
            '<span class="hero-eyebrow">' + ICONS.spark + "&nbsp;Community lost &amp; found</span>" +
            '<h1>Lost something?<br><em>Let&rsquo;s bring<br>it back.</em></h1>' +
            '<p class="hero-lede">A shared board for your school and residential community. Report, browse and reunite belongings with their owners.</p>' +
          '</div>' +
          '<div>' +
            '<div class="hero-actions">' +
              '<a class="btn btn-hero-primary" href="#/report?type=lost">I Lost Something</a>' +
              '<a class="btn btn-hero-ghost" href="#/report?type=found">I Found Something</a>' +
            '</div>' +
            '<div class="hero-search-row" style="margin-top:1.4rem;max-width:420px">' +
              '<div class="search-wrap" style="--search-bg:#1e2a23">' + ICONS.search +
                '<input type="search" id="homeSearch" class="search-input" style="background:rgba(255,255,255,0.08);border-color:rgba(240,236,226,0.2);color:#f0ece2" placeholder="Search items, locations, categories&hellip;" aria-label="Search listings">' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-right">' +
          '<p class="hero-right-label">Community snapshot</p>' +
          '<div class="hero-stat lost">' +
            '<span class="hero-stat-num">' + lostCount + '</span>' +
            '<span class="hero-stat-label">Lost items waiting to be found</span>' +
          '</div>' +
          '<div class="hero-stat found">' +
            '<span class="hero-stat-num">' + foundCount + '</span>' +
            '<span class="hero-stat-label">Found items waiting for owners</span>' +
          '</div>' +
          '<div class="hero-stat returned">' +
            '<span class="hero-stat-num">' + returnedCount + '</span>' +
            '<span class="hero-stat-label">Belongings successfully returned</span>' +
          '</div>' +
        '</div>' +
      '</section>' +

      /* ---- POSSIBLE MATCHES ---- */
      '<section class="section" aria-labelledby="matchTitle">' +
        '<div class="section-head">' +
          '<div>' +
            '<p class="section-eyebrow">Smart suggestions</p>' +
            '<h2 class="section-title" id="matchTitle">Possible Matches</h2>' +
            '<p class="section-sub">Items compared by name, category, description and location. Suggestions only &mdash; please verify before contacting.</p>' +
          '</div>' +
        '</div>' +
        (matches.length ? matchListHTML(matches) :
          '<div class="empty-state"><div class="empty-icon">' + ICONS.empty + "</div>" +
          "<h3>No possible matches right now</h3>" +
          "<p>When a lost and found report share similar details, they will appear here as suggestions.</p></div>") +
      "</section>" +

      /* ---- RECENT LISTINGS ---- */
      '<section class="section" aria-labelledby="recentTitle">' +
        '<div class="section-head">' +
          '<div>' +
            '<p class="section-eyebrow">Latest reports</p>' +
            '<h2 class="section-title" id="recentTitle">Recent Listings</h2>' +
            '<p class="section-sub">The newest lost and found reports from the community board.</p>' +
          '</div>' +
          '<a class="section-link" href="#/browse">View all &rarr;</a>' +
        '</div>' +
        (recent.length ? '<div class="card-grid">' + recent.map((i) => itemCardHTML(i)).join("") + "</div>" :
          '<div class="empty-state"><div class="empty-icon">' + ICONS.empty + "</div><h3>Nothing posted yet</h3><p>Be the first to report a lost or found item in your community.</p></div>") +
      "</section>";

    const search = $("#homeSearch");
    if (search) {
      search.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          location.hash = "#/browse?q=" + encodeURIComponent(search.value.trim());
        }
      });
    }
  }

  function matchListHTML(matches) {
    return '<div class="match-list">' + matches.map((m) => {
      const pairFor = (item) =>
        '<div class="match-item">' +
          '<div class="item-card-top">' + typeChip(item) + "</div>" +
          '<h3 class="item-name">' + esc(item.name) + "</h3>" +
          '<span class="meta-row">' + ICONS.tag + "<span>" + esc(item.category) + "</span></span>" +
          '<span class="meta-row">' + ICONS.pin + "<span>" + esc(item.location) + "</span></span>" +
          '<span class="meta-row">' + ICONS.cal + "<span>" + esc(formatDate(item.date)) + "</span></span>" +
          '<div class="match-item-actions"><button class="btn btn-ghost btn-sm" data-open-item="' + esc(item.id) + '">View details</button></div>' +
        "</div>";
      return (
        '<article class="match-card">' +
          '<div class="match-why">' + m.reasons.map((r) => "<span class=\"chip\">" + esc(r) + "</span>").join("") +
            '<span class="match-note">Suggested by Reunite &mdash; please verify yourself.</span></div>' +
          '<div class="match-pair">' + pairFor(m.lost) + '<span class="match-vs">maybe</span>' + pairFor(m.found) + "</div>" +
        "</article>"
      );
    }).join("") + "</div>";
  }

  /* ================= BROWSE ================= */

  const browseState = { q: "", type: "all", category: "all" };

  function renderBrowse() {
    const { params } = parseRoute();
    const qFromUrl = params.get("q");
    if (qFromUrl != null) browseState.q = qFromUrl;

    app.innerHTML =
      "<h1 class=\"page-title\">Browse Items</h1>" +
      '<p class="page-sub">All active lost and found reports on the community board. Returned items move to their own section.</p>' +
      '<div class="toolbar">' +
        '<div class="search-wrap">' + ICONS.search +
          '<input type="search" id="browseSearch" class="search-input" placeholder="Search items, categories, locations&hellip;" value="' + esc(browseState.q) + '" aria-label="Search listings">' +
        "</div>" +
        '<div class="filter-group" role="tablist" aria-label="Filter by type">' +
          '<button class="filter-btn" data-type="all">All items</button>' +
          '<button class="filter-btn" data-type="lost">Lost</button>' +
          '<button class="filter-btn" data-type="found">Found</button>' +
        "</div>" +
        '<select class="select" id="categoryFilter" aria-label="Filter by category">' +
          '<option value="all">All categories</option>' +
          store.CATEGORIES.map((c) => '<option value="' + esc(c) + '"' + (browseState.category === c ? " selected" : "") + ">" + esc(c) + "</option>").join("") +
        "</select>" +
      "</div>" +
      '<p class="result-count" id="resultCount" aria-live="polite"></p>' +
      '<div id="browseResults" class="card-grid"></div>';

    const search = $("#browseSearch");
    const typeBtns = $$(".filter-btn");
    const catSel = $("#categoryFilter");

    typeBtns.forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-type") === browseState.type);
      b.addEventListener("click", () => {
        browseState.type = b.getAttribute("data-type");
        typeBtns.forEach((x) => x.classList.toggle("active", x === b));
        updateResults();
      });
    });

    catSel.addEventListener("change", () => { browseState.category = catSel.value; updateResults(); });

    let debounce;
    search.addEventListener("input", () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => { browseState.q = search.value; updateResults(); }, 120);
    });

    function updateResults() {
      const grid = $("#browseResults");
      const count = $("#resultCount");
      let items = store.getActive();
      items = items.filter((i) =>
        (browseState.type === "all" || i.type === browseState.type) &&
        (browseState.category === "all" || i.category === browseState.category) &&
        matchesQuery(i, browseState.q));
      items.sort((a, b) => b.createdAt - a.createdAt);

      count.textContent = items.length
        ? "Showing " + items.length + " active listing" + (items.length > 1 ? "s" : "")
        : "No listings match your search and filters.";

      grid.innerHTML = items.length
        ? items.map((i) => itemCardHTML(i)).join("")
        : '<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">' + ICONS.empty + "</div>" +
          "<h3>Nothing found</h3>" +
          "<p>Try a different search term, or clear the category filter. If it is your item, report it as lost so the community can look out for it.</p>" +
          '<a class="btn btn-primary btn-sm" href="#/report?type=lost" style="margin-top:0.25rem">Report a lost item</a></div>';
    }

    updateResults();
  }

  /* ================= REPORT FORM ================= */

  function renderReport(mode) {
    const isLost = mode === "lost";
    const today = new Date().toISOString().slice(0, 10);

    app.innerHTML =
      "<h1 class=\"page-title\">Report a " + (isLost ? "Lost" : "Found") + " Item</h1>" +
      '<p class="page-sub">Give as much detail as you can. The more specific the description and location, the easier it is for someone to recognise the item.</p>' +
      '<div class="form-card">' +
        '<div class="form-mode-tabs">' +
          '<a class="mode-tab lost' + (isLost ? " active" : "") + '" href="#/report?type=lost">Report Lost Item<span class="mode-sub">I lost something</span></a>' +
          '<a class="mode-tab found' + (!isLost ? " active" : "") + '" href="#/report?type=found">Report Found Item<span class="mode-sub">I found something</span></a>' +
        "</div>" +
        '<div class="form-success" id="formSuccess" hidden></div>' +
        '<form id="reportForm" novalidate>' +
          '<div class="field" data-field="name">' +
            '<label for="fName">Item name <span class="req">*</span></label>' +
            '<input type="text" id="fName" maxlength="70" placeholder="e.g. Blue Milton water bottle">' +
            '<p class="field-error"></p>' +
          "</div>" +
          '<div class="field-row">' +
            '<div class="field" data-field="category">' +
              '<label for="fCategory">Category <span class="req">*</span></label>' +
              '<select id="fCategory">' +
                "<option value=\"\">Select a category</option>" +
                store.CATEGORIES.map((c) => "<option>" + esc(c) + "</option>").join("") +
              "</select>" +
              '<p class="field-error"></p>' +
            "</div>" +
            '<div class="field" data-field="date">' +
              '<label for="fDate">Date ' + (isLost ? "lost" : "found") + ' <span class="req">*</span></label>' +
              '<input type="date" id="fDate" max="' + today + '">' +
              '<p class="field-error"></p>' +
            "</div>" +
          "</div>" +
          '<div class="field" data-field="location">' +
            '<label for="fLocation">Where was it ' + (isLost ? "lost" : "found") + '? <span class="req">*</span></label>' +
            '<input type="text" id="fLocation" maxlength="90" placeholder="e.g. Library reading hall, 2nd floor">' +
            '<p class="field-error"></p>' +
          "</div>" +
          '<div class="field" data-field="description">' +
            '<label for="fDesc">Description <span class="req">*</span></label>' +
            '<textarea id="fDesc" maxlength="500" placeholder="Colour, brand, distinguishing marks, contents, anything that helps identify it."></textarea>' +
            '<p class="hint">Aim for 2&ndash;3 sentences. Mention any unique detail (stickers, dents, engravings).</p>' +
            '<p class="field-error"></p>' +
          "</div>" +
          '<div class="field" data-field="photo">' +
            '<label>Item photo <span style="color:var(--ink-faint);font-weight:400">(optional)</span></label>' +
            '<div class="photo-drop" id="photoDrop" role="button" tabindex="0" aria-label="Upload a photo">' +
              ICONS.camera + "<span>Click to add a photo</span>" +
              '<input type="file" id="fPhoto" accept="image/*">' +
            "</div>" +
            '<div class="photo-preview-wrap" id="photoPreviewWrap" hidden><img id="photoPreview" class="photo-preview" alt="Selected item photo"><button type="button" class="photo-remove" id="photoRemove">Remove</button></div>' +
            '<p class="field-error"></p>' +
          "</div>" +
          '<div class="form-actions">' +
            '<a class="btn btn-ghost" href="#/browse">Cancel</a>' +
            '<button type="submit" class="btn btn-primary" id="submitBtn">' + (isLost ? "Report Lost Item" : "Report Found Item") + "</button>" +
          "</div>" +
        "</form>" +
      "</div>";

    // ---- photo upload with resize ----
    let photoData = null;
    const drop = $("#photoDrop");
    const input = $("#fPhoto");
    const previewWrap = $("#photoPreviewWrap");
    const preview = $("#photoPreview");

    function handleFile(file) {
      if (!file || !file.type.startsWith("image/")) {
        showFieldError("photo", "Please choose an image file (JPG, PNG, WebP).");
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        showFieldError("photo", "That image is too large. Please use one under 12 MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 720;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          photoData = canvas.toDataURL("image/jpeg", 0.82);
          preview.src = photoData;
          previewWrap.hidden = false;
          drop.style.display = "none";
          clearFieldError("photo");
        };
        img.onerror = () => showFieldError("photo", "Could not read that image. Try another file.");
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }

    drop.addEventListener("click", () => input.click());
    drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("dragover"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("dragover"));
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      drop.classList.remove("dragover");
      if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
    });
    input.addEventListener("change", () => { if (input.files.length) handleFile(input.files[0]); });
    $("#photoRemove").addEventListener("click", () => {
      photoData = null;
      previewWrap.hidden = true;
      drop.style.display = "";
      input.value = "";
    });

    // ---- validation ----
    function setInvalid(fieldId, message) {
      const wrap = $('[data-field="' + fieldId + '"]', app);
      wrap.classList.add("invalid");
      $(".field-error", wrap).textContent = message;
    }
    function clearFieldError(fieldId) {
      const wrap = $('[data-field="' + fieldId + '"]', app);
      wrap.classList.remove("invalid");
    }
    function showFieldError(fieldId, message) { setInvalid(fieldId, message); }

    // Live-clear errors as the user types
    [["fName", "name"], ["fCategory", "category"], ["fDate", "date"], ["fLocation", "location"], ["fDesc", "description"]].forEach(([id, field]) => {
      $("#" + id).addEventListener("input", () => clearFieldError(field));
    });

    function validate() {
      let ok = true;
      const name = $("#fName").value.trim();
      const category = $("#fCategory").value;
      const date = $("#fDate").value;
      const location = $("#fLocation").value.trim();
      const description = $("#fDesc").value.trim();

      if (name.length < 3) { setInvalid("name", "Please enter the item name (at least 3 characters)."); ok = false; }
      if (!category) { setInvalid("category", "Please choose a category."); ok = false; }
      if (!date) { setInvalid("date", "Please pick the date it was " + (isLost ? "lost" : "found") + "."); ok = false; }
      else if (date > today) { setInvalid("date", "The date cannot be in the future."); ok = false; }
      if (location.length < 3) { setInvalid("location", "Please describe where it was " + (isLost ? "lost" : "found") + "."); ok = false; }
      if (description.length < 10) { setInvalid("description", "Please write a short description (at least 10 characters) so the item can be identified."); ok = false; }
      return ok;
    }

    $("#reportForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate()) {
        const firstInvalid = $(".field.invalid input, .field.invalid select, .field.invalid textarea", app);
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      const item = store.addItem({
        type: mode,
        name: $("#fName").value.trim(),
        category: $("#fCategory").value,
        location: $("#fLocation").value.trim(),
        date: $("#fDate").value,
        description: $("#fDesc").value.trim(),
        photo: photoData,
      });
      const success = $("#formSuccess");
      success.hidden = false;
      success.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px"><path d="M20 6L9 17l-5-5"/></svg>' +
        "<div><strong>" + esc(item.name) + "</strong> has been posted to the " + (isLost ? "lost" : "found") +
        " board. " + (isLost ? "If someone reports finding it, you will see a match suggestion." : "If the owner sees it, they can send you a claim request.") + "</div>";
      $("#reportForm").reset();
      photoData = null;
      previewWrap.hidden = true;
      drop.style.display = "";
      success.scrollIntoView({ behavior: "smooth", block: "center" });
      toast((isLost ? "Lost item" : "Found item") + " reported successfully.", "success");
    });
  }

  /* ================= RETURNED ================= */

  function renderReturned() {
    const items = store.getReturned().sort((a, b) => (b.returnedAt || 0) - (a.returnedAt || 0));
    app.innerHTML =
      '<h1 class="page-title">Returned Items</h1>' +
      '<p class="page-sub">Belongings that made it back to their owners. These are no longer on the active board.</p>' +
      (items.length
        ? '<div class="card-grid">' + items.map((i) =>
            '<article class="item-card" style="cursor:default">' +
              '<img class="item-photo" src="' + esc(photoFor(i)) + '" alt="Photo of ' + esc(i.name) + '" loading="lazy">' +
              '<div class="item-card-body">' +
                '<div class="item-card-top"><span class="returned-stamp">' + ICONS.check + " Reunited</span>" +
                  (i.sample ? '<span class="chip chip-sample">Sample</span>' : "") + "</div>" +
                '<h3 class="item-name">' + esc(i.name) + "</h3>" +
                '<p class="item-desc">' + esc(i.description) + "</p>" +
                '<div class="item-meta">' +
                  '<span class="meta-row">' + ICONS.tag + '<span class="meta-strong">' + esc(i.category) + "</span></span>" +
                  '<span class="meta-row">' + ICONS.pin + "<span>" + esc(i.location) + "</span></span>" +
                  '<span class="meta-row">' + ICONS.cal + "<span>Reported " + esc(formatDate(i.date)) +
                    (i.returnedAt ? " &middot; returned " + esc(timeAgo(i.returnedAt)) : "") + "</span></span>" +
                "</div>" +
              "</div>" +
            "</article>"
          ).join("") + "</div>"
        : '<div class="empty-state"><div class="empty-icon">' + ICONS.empty + "</div><h3>Nothing returned yet</h3>" +
          "<p>When a reporter marks an item as returned after verifying a claim, it moves here with a &ldquo;Reunited&rdquo; stamp.</p></div>");
  }

  /* ================= CLAIM REQUESTS ================= */

  function allClaims() {
    const out = [];
    for (const item of store.getAll()) {
      for (const claim of item.claims || []) {
        out.push({ item, claim });
      }
    }
    return out.sort((a, b) => b.claim.createdAt - a.claim.createdAt);
  }

  function renderRequests() {
    const rows = allClaims();
    app.innerHTML =
      '<h1 class="page-title">Claim Requests</h1>' +
      '<p class="page-sub">Private responses to listings. Contact details are shown only here and are never displayed on public listing cards. ' +
      "The person who reported the item can review the description and, once verified, mark the item as returned." +
      (rows.length ? "" : "") + "</p>" +
      '<div class="request-list" id="requestList"></div>';
    renderRequestList();
  }

  function renderRequestList() {
    const listEl = $("#requestList");
    if (!listEl) return;
    const rows = allClaims();
    if (!rows.length) {
      listEl.innerHTML =
        '<div class="empty-state"><div class="empty-icon">' + ICONS.empty + "</div>" +
        "<h3>No claim requests yet</h3>" +
        "<p>When someone taps &ldquo;This is Mine&rdquo; on a found item or &ldquo;I Found This&rdquo; on a lost item, their request appears here.</p></div>";
      return;
    }
    listEl.innerHTML = rows.map(({ item, claim }) => {
      const isMine = claim.kind === "mine";
      const returned = item.status === "returned";
      return (
        '<article class="request-card">' +
          '<img class="request-thumb" src="' + esc(photoFor(item)) + '" alt="">' +
          '<div class="request-main">' +
            '<div class="request-item-name">' + esc(item.name) + " " + typeChip(item) + (item.sample ? ' <span class="chip chip-sample">Sample</span>' : "") + "</div>" +
            '<div class="request-meta">' + (isMine ? "Owner claiming a found item" : "Someone responding to a lost item") + " &middot; " + esc(timeAgo(claim.createdAt)) + "</div>" +
            '<div class="request-msg">&ldquo;' + esc(claim.message) + "&rdquo;</div>" +
            '<div class="request-contact">' + ICONS.mail + esc(claim.name) + " &mdash; " + esc(claim.contact) + "</div>" +
            (returned
              ? '<span class="chip chip-returned">Already returned</span>'
              : '<div class="request-actions">' +
                  '<button class="btn btn-primary btn-sm" data-mark-returned="' + esc(item.id) + '">Mark as Returned</button>' +
                  '<button class="btn btn-ghost btn-sm" data-open-item="' + esc(item.id) + '">View listing</button>' +
                  '<button class="btn btn-danger-quiet btn-sm" data-dismiss-claim="' + esc(item.id) + ":" + esc(claim.id) + '">Dismiss request</button>' +
                "</div>") +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  // Global click delegation for dynamic buttons (mark returned, open item, dismiss claim)
  document.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open-item]");
    if (openBtn) { openItemModal(openBtn.getAttribute("data-open-item")); return; }

    const returnBtn = e.target.closest("[data-mark-returned]");
    if (returnBtn) {
      const id = returnBtn.getAttribute("data-mark-returned");
      const item = store.getById(id);
      if (!item) return;
      openConfirmModal(
        "Mark as returned?",
        "This will remove “" + item.name + "” from the active board and move it to the Returned section. Only do this once you have handed the item back and verified the claim.",
        () => {
          store.markReturned(id);
          toast("“" + item.name + "” marked as returned. It moved to the Returned section.", "success");
          closeModal();
          if (currentPath === "requests") renderRequestList();
          render();
        }
      );
      return;
    }

    const dismissBtn = e.target.closest("[data-dismiss-claim]");
    if (dismissBtn) {
      const [itemId, claimId] = dismissBtn.getAttribute("data-dismiss-claim").split(":");
      store.removeClaim(itemId, claimId);
      toast("Claim request dismissed.");
      renderRequestList();
    }
  });

  /* ================= ITEM MODAL ================= */

  function openConfirmModal(title, text, onConfirm) {
    openModal(
      '<div class="modal-body">' +
        '<h3 class="modal-title">' + esc(title) + "</h3>" +
        '<p style="color:var(--ink-soft);font-size:0.92rem">' + esc(text) + "</p>" +
        '<div class="modal-actions" style="margin-top:1.25rem;justify-content:flex-end">' +
          '<button class="btn btn-ghost" data-close-modal>Cancel</button>' +
          '<button class="btn btn-primary" id="confirmYes">Yes, continue</button>' +
        "</div>" +
      "</div>"
    );
    $("#confirmYes").addEventListener("click", onConfirm);
  }

  function openItemModal(itemId) {
    const item = store.getById(itemId);
    if (!item) return;
    const matches = item.status === "active" ? ReuniteMatch.matchesFor(item, store.getAll(), 2) : [];
    const claims = item.claims || [];
    const active = item.status === "active";

    const primaryAction = !active
      ? '<span class="returned-stamp">' + ICONS.check + " Reunited</span>"
      : item.type === "found"
        ? '<button class="btn btn-primary" data-claim="mine">This is Mine</button>'
        : '<button class="btn btn-primary" data-claim="found-this">I Found This</button>';

    openModal(
      '<div class="modal-header-relative">' +
        '<img class="modal-photo" src="' + esc(photoFor(item)) + '" alt="Photo of ' + esc(item.name) + '">' +
        '<button class="modal-close" data-close-modal aria-label="Close">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        "</button>" +
      "</div>" +
      '<div class="modal-body">' +
        '<div class="item-card-top" style="margin-bottom:0.4rem">' + typeChip(item) +
          (item.sample ? '<span class="chip chip-sample">Sample data</span>' : "") + "</div>" +
        '<h3 class="modal-title">' + esc(item.name) + "</h3>" +
        '<div class="modal-details">' +
          '<span class="meta-row">' + ICONS.tag + '<span class="meta-strong" style="font-size:0.9rem">' + esc(item.category) + "</span></span>" +
          '<span class="meta-row">' + ICONS.pin + '<span style="font-size:0.9rem">' + esc(item.location) + "</span></span>" +
          '<span class="meta-row">' + ICONS.cal + '<span style="font-size:0.9rem">' + esc(item.type === "lost" ? "Lost on " : "Found on ") + esc(formatDate(item.date)) + "</span></span>" +
        "</div>" +
        '<p class="modal-desc">' + esc(item.description) + "</p>" +
        '<div class="modal-actions">' + primaryAction +
          (active ? '<button class="btn btn-amber" data-mark-returned="' + esc(item.id) + '">Mark as Returned</button>' : "") +
        "</div>" +
        (active
          ? '<p class="modal-note">Contact details stay private. When you claim or respond, your contact is shared only through the claim request, not on the public card.</p>'
          : '<p class="modal-note">This item has been returned to its owner and is no longer on the active board.</p>') +
        (matches.length
          ? '<div style="margin-top:1.1rem;border-top:1px solid var(--line-soft);padding-top:1rem">' +
              '<h4 style="font-size:0.85rem;font-weight:700;color:var(--green);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:0.5rem">Possible matching ' + (item.type === "lost" ? "found" : "lost") + " report" + (matches.length > 1 ? "s" : "") + "</h4>" +
              '<div class="claim-list">' + matches.map((m) => {
                const other = item.type === "lost" ? m.found : m.lost;
                return '<div class="claim-entry"><div class="claim-head"><span class="claim-name">' + esc(other.name) + "</span>" + typeChip(other) + "</div>" +
                  '<p class="claim-msg" style="margin:0.25rem 0 0.4rem">' + esc(other.description.slice(0, 120)) + (other.description.length > 120 ? "&hellip;" : "") + "</p>" +
                  '<div class="match-why" style="margin:0">' + m.reasons.map((r) => "<span class=\"chip\">" + esc(r) + "</span>").join("") + "</div>" +
                  '<div class="match-item-actions" style="margin-top:0.4rem"><button class="btn btn-ghost btn-sm" data-open-item="' + esc(other.id) + '" data-replace-modal>View listing</button></div></div>';
              }).join("") + "</div></div>"
          : "") +
        (claims.length
          ? '<div style="margin-top:1.1rem;border-top:1px solid var(--line-soft);padding-top:1rem">' +
              '<h4 style="font-size:0.85rem;font-weight:700;color:var(--amber-ink);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:0.5rem">Claim requests (' + claims.length + ")</h4>" +
              '<div class="claim-list">' + claims.map((c) =>
                '<div class="claim-entry">' +
                  '<div class="claim-head"><span class="claim-name">' + esc(c.name) + "</span>" +
                    '<span class="claim-date">' + (c.kind === "mine" ? "Claiming this item" : "Says they found it") + " &middot; " + esc(timeAgo(c.createdAt)) + "</span></div>" +
                  '<p class="claim-msg">' + esc(c.message) + "</p>" +
                  '<span class="claim-contact">' + ICONS.mail + esc(c.contact) + "</span>" +
                "</div>"
              ).join("") + "</div></div>"
          : "") +
      "</div>"
    );

    const claimBtn = $("[data-claim]", $("#modal"));
    if (claimBtn) claimBtn.addEventListener("click", () => openClaimModal(item, claimBtn.getAttribute("data-claim")));
  }

  /* ================= CLAIM MODAL ================= */

  function openClaimModal(item, kind) {
    const isMine = kind === "mine";
    openModal(
      '<div class="modal-body">' +
        '<h3 class="modal-title">' + (isMine ? "Claim this item" : "Tell the owner you found it") + "</h3>" +
        '<p style="color:var(--ink-soft);font-size:0.92rem;margin-bottom:1.25rem">' +
          (isMine
            ? "Describe something only the owner would know about “" + esc(item.name) + "”, and leave a way to be contacted. The reporter will verify your claim before handing it over."
            : "The person who lost “" + esc(item.name) + "” is looking for it. Describe where you have it and how you can return it, and leave a contact.") +
        "</p>" +
        '<form id="claimForm" novalidate>' +
          '<div class="field" data-cfield="name">' +
            '<label for="cName">Your name <span class="req">*</span></label>' +
            '<input type="text" id="cName" maxlength="60" placeholder="Full name or how the community knows you">' +
            '<p class="field-error"></p>' +
          "</div>" +
          '<div class="field" data-cfield="contact">' +
            '<label for="cContact">Contact (phone or email) <span class="req">*</span></label>' +
            '<input type="text" id="cContact" maxlength="80" placeholder="e.g. 98xxxxxx10 or you@example.com">' +
            '<p class="hint">Shown only in the private claim request, never on the public card.</p>' +
            '<p class="field-error"></p>' +
          "</div>" +
          '<div class="field" data-cfield="message">' +
            '<label for="cMessage">How can you prove it&rsquo;s yours / where do you have it? <span class="req">*</span></label>' +
            '<textarea id="cMessage" maxlength="400" placeholder="e.g. It has my name written inside the cap and a rocket sticker on the lid."></textarea>' +
            '<p class="field-error"></p>' +
          "</div>" +
          '<div class="form-actions" style="margin-top:0.5rem">' +
            '<button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>' +
            '<button type="submit" class="btn btn-primary">Send ' + (isMine ? "claim" : "message") + "</button>" +
          "</div>" +
        "</form>" +
      "</div>"
    );

    function cInvalid(field, msg) {
      const wrap = $('[data-cfield="' + field + '"]', $("#modal"));
      wrap.classList.add("invalid");
      $(".field-error", wrap).textContent = msg;
    }
    ["cName", "cContact", "cMessage"].forEach((id) => {
      $("#" + id).addEventListener("input", (e) => {
        const field = e.target.id === "cName" ? "name" : e.target.id === "cContact" ? "contact" : "message";
        $('[data-cfield="' + field + '"]', $("#modal")).classList.remove("invalid");
      });
    });

    $("#claimForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#cName").value.trim();
      const contact = $("#cContact").value.trim();
      const message = $("#cMessage").value.trim();
      let ok = true;
      if (name.length < 2) { cInvalid("name", "Please enter your name."); ok = false; }
      const looksEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact);
      const looksPhone = contact.replace(/[^\d]/g, "").length >= 8;
      if (!looksEmail && !looksPhone) { cInvalid("contact", "Please enter a valid phone number or email address."); ok = false; }
      if (message.length < 10) { cInvalid("message", "Please write at least a sentence so the reporter can verify it (10+ characters)."); ok = false; }
      if (!ok) return;

      store.addClaim(item.id, { kind, name, contact, message });
      closeModal();
      toast(isMine ? "Claim sent. The reporter can now review it under Claim Requests." : "Message sent to the lost item’s reporter via Claim Requests.", "success");
      if (currentPath === "requests") renderRequestList();
      openItemModal(item.id); // refresh modal with the new claim visible
    });
  }

  /* ================= MODAL PLUMBING ================= */

  const overlay = $("#modalOverlay");
  const modalEl = $("#modal");

  function openModal(html) {
    modalEl.innerHTML = html;
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    modalEl.scrollTop = 0;
    const firstInput = $("input, textarea, button:not(.modal-close)", modalEl);
    if (firstInput) firstInput.focus({ preventScroll: true });
  }

  function closeModal() {
    overlay.hidden = true;
    modalEl.innerHTML = "";
    document.body.style.overflow = "";
  }

  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) closeModal(); });
  modalEl.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-modal]")) { closeModal(); return; }
    const replace = e.target.closest("[data-replace-modal]");
    if (replace) return; // handled by the global [data-open-item] delegation
  });

  /* ================= SETTINGS ================= */

  function renderSettings() {
    const STORAGE_KEY = "reunite.items.v1";
    const totalItems = store.getAll().length;
    const activeItems = store.getActive().length;
    const returnedItems = store.getReturned().length;
    const totalClaims = store.getAll().reduce((n, i) => n + (i.claims || []).length, 0);

    // Preference keys
    const prefs = JSON.parse(localStorage.getItem("reunite.prefs.v1") || "{}");
    const communityName = prefs.communityName || "";
    const notifyMatches = prefs.notifyMatches !== false;

    app.innerHTML =
      '<div class="settings-page">' +

      /* Header */
      '<div class="settings-header">' +
        '<h1 class="page-title">Settings</h1>' +
        '<p class="page-sub" style="margin-bottom:0">Manage your Reunite preferences and community data.</p>' +
      '</div>' +

      /* Community */
      '<div class="settings-section">' +
        '<h2 class="settings-section-title">Community</h2>' +
        '<div class="settings-card">' +
          '<div class="settings-row">' +
            '<div class="settings-row-label">' +
              '<span class="settings-row-name">Community name</span>' +
              '<span class="settings-row-desc">Shown as a label on your board (optional)</span>' +
            '</div>' +
            '<input id="sCommunityName" class="settings-input" type="text" maxlength="60" placeholder="e.g. DPS Rohini, Green Valley Society" value="' + esc(communityName) + '">' +
          '</div>' +
          '<div class="settings-row settings-row-toggle">' +
            '<div class="settings-row-label">' +
              '<span class="settings-row-name">Highlight possible matches</span>' +
              '<span class="settings-row-desc">Show the Possible Matches section on the home page</span>' +
            '</div>' +
            '<label class="toggle" aria-label="Toggle match highlights">' +
              '<input type="checkbox" id="sNotifyMatches"' + (notifyMatches ? " checked" : "") + '>' +
              '<span class="toggle-track"><span class="toggle-thumb"></span></span>' +
            '</label>' +
          '</div>' +
          '<div class="settings-actions">' +
            '<button class="btn btn-primary btn-sm" id="savePrefsBtn">Save preferences</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* Stats */
      '<div class="settings-section">' +
        '<h2 class="settings-section-title">Board summary</h2>' +
        '<div class="settings-card settings-stats-grid">' +
          '<div class="settings-stat"><span class="settings-stat-num">' + totalItems + '</span><span class="settings-stat-label">Total listings</span></div>' +
          '<div class="settings-stat"><span class="settings-stat-num">' + activeItems + '</span><span class="settings-stat-label">Active</span></div>' +
          '<div class="settings-stat"><span class="settings-stat-num">' + returnedItems + '</span><span class="settings-stat-label">Returned</span></div>' +
          '<div class="settings-stat"><span class="settings-stat-num">' + totalClaims + '</span><span class="settings-stat-label">Claim requests</span></div>' +
        '</div>' +
      '</div>' +

      /* Navigation */
      '<div class="settings-section">' +
        '<h2 class="settings-section-title">Quick links</h2>' +
        '<div class="settings-card settings-links">' +
          '<a href="#/browse" class="settings-link-row">' +
            '<span>Browse all items</span>' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>' +
          '</a>' +
          '<a href="#/returned" class="settings-link-row">' +
            '<span>Returned items</span>' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>' +
          '</a>' +
          '<a href="#/requests" class="settings-link-row">' +
            '<span>Claim requests</span>' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>' +
          '</a>' +
        '</div>' +
      '</div>' +

      /* Data */
      '<div class="settings-section">' +
        '<h2 class="settings-section-title">Data</h2>' +
        '<div class="settings-card">' +
          '<div class="settings-row">' +
            '<div class="settings-row-label">' +
              '<span class="settings-row-name">Clear all listings</span>' +
              '<span class="settings-row-desc">Removes every listing and reloads the sample data. Cannot be undone.</span>' +
            '</div>' +
            '<button class="btn btn-danger-quiet btn-sm" id="clearDataBtn">Clear data</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* About */
      '<div class="settings-section">' +
        '<h2 class="settings-section-title">About</h2>' +
        '<div class="settings-card settings-about">' +
          '<div class="settings-about-logo">' +
            '<svg viewBox="0 0 32 32" width="32" height="32"><rect width="32" height="32" rx="8" fill="#2b5c40"/><path d="M9 16.5l4.5 4.5L23 11.5" stroke="#f0ece2" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
            '<span>Reunite</span>' +
          '</div>' +
          '<p>A community lost &amp; found board for schools and residential societies.</p>' +
          '<p class="settings-about-note">All data is stored locally in your browser. Claim requests are only visible on this device and are not sent to other users.</p>' +
          '<p class="settings-version">Version 1.0 &nbsp;&middot;&nbsp; Local demo</p>' +
        '</div>' +
      '</div>' +

      '</div>'; // .settings-page

    // Save prefs
    $("#savePrefsBtn").addEventListener("click", () => {
      const updated = {
        communityName: $("#sCommunityName").value.trim(),
        notifyMatches: $("#sNotifyMatches").checked,
      };
      localStorage.setItem("reunite.prefs.v1", JSON.stringify(updated));
      toast("Preferences saved.", "success");
    });

    // Clear data
    $("#clearDataBtn").addEventListener("click", () => {
      openConfirmModal(
        "Clear all listings?",
        "This will permanently delete every listing, photo and claim request and reload the original sample data. This cannot be undone.",
        () => {
          localStorage.removeItem("reunite.items.v1");
          location.reload();
        }
      );
    });
  }

  /* ================= BOOT ================= */

  if (!location.hash) location.hash = "#/home";
  render();
})();
