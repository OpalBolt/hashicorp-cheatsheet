"use strict";

/* ---------- helpers ---------- */

function el(tag, attrs, ...kids) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (key === "class") node.className = value;
    else node.setAttribute(key, value);
  }
  for (const kid of kids) {
    if (kid == null) continue;
    node.append(
      kid instanceof Node ? kid : document.createTextNode(String(kid)),
    );
  }
  return node;
}

function markScrollable(pre) {
  if (pre.scrollWidth > pre.clientWidth) pre.setAttribute("tabindex", "0");
  else pre.removeAttribute("tabindex");
}

const scrollObserver =
  typeof ResizeObserver !== "undefined"
    ? new ResizeObserver((entries) =>
        entries.forEach((e) => markScrollable(e.target)),
      )
    : null;

if (scrollObserver) {
  new MutationObserver((records) => {
    for (const rec of records) {
      for (const node of rec.removedNodes) {
        if (!(node instanceof Element) || node.isConnected) continue;
        const pres =
          node.tagName === "PRE" ? [node] : [...node.querySelectorAll("pre")];
        pres.forEach((pre) => scrollObserver.unobserve(pre));
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
} else {
  window.addEventListener("resize", () =>
    document.querySelectorAll("pre").forEach(markScrollable),
  );
}

function trackPre(pre) {
  if (scrollObserver) scrollObserver.observe(pre);
  requestAnimationFrame(() => markScrollable(pre));
  return pre;
}

function codeBlock(text) {
  return trackPre(el("pre", null, el("code", null, text)));
}

/* ---------- tabs ---------- */

// Rail only: sub-tab rows carry role="tab" too and must stay out of this list.
const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];

function selectTab(tab, focus = true) {
  for (const t of tabs) {
    const active = t === tab;
    t.setAttribute("aria-selected", String(active));
    t.tabIndex = active ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !active;
  }
  // The open view lives in the URL, so a link or a reload lands on it.
  // A tab with sub pages keeps the open sub page in the URL, not just the tab.
  const sub = document
    .getElementById(tab.getAttribute("aria-controls"))
    .querySelector('.subtabs [aria-selected="true"]');
  history.replaceState(
    null,
    "",
    sub ? `#${sub.id.slice(7)}` : `#${tab.id.slice(4)}`,
  );
  // Keeps the chosen tab visible in the sideways tab row on narrow screens.
  tab.scrollIntoView({ block: "nearest", inline: "nearest" });
  if (focus) tab.focus();
}

tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => {
    selectTab(tab);
    window.scrollTo({ top: 0 });
  });
  tab.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
      event.key
    ];
    if (!step) return;
    event.preventDefault();
    selectTab(tabs[(i + step + tabs.length) % tabs.length]);
  });
});

/* ---------- sub-tabs: a second level inside a panel ---------- */

const subtabs = [...document.querySelectorAll('.subtabs [role="tab"]')];

// Same idea as selectTab, scoped to one row: it never touches the rail.
function selectSubTab(subtab, focus = true, writeHash = true) {
  const row = subtab.closest(".subtabs");
  for (const t of row.querySelectorAll('[role="tab"]')) {
    const active = t === subtab;
    t.setAttribute("aria-selected", String(active));
    t.tabIndex = active ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !active;
  }
  if (writeHash) history.replaceState(null, "", `#${subtab.id.slice(7)}`);
  if (focus) subtab.focus();
}

for (const row of document.querySelectorAll(".subtabs")) {
  const rowTabs = [...row.querySelectorAll('[role="tab"]')];
  rowTabs.forEach((subtab, i) => {
    subtab.addEventListener("click", () => {
      selectSubTab(subtab);
      window.scrollTo({ top: 0 });
    });
    subtab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
        event.key
      ];
      if (!step) return;
      event.preventDefault();
      selectSubTab(rowTabs[(i + step + rowTabs.length) % rowTabs.length]);
    });
  });
  // First page of each row is the default, chosen without touching the URL.
  selectSubTab(rowTabs[0], false, false);
}

function selectText(node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

// Uses the clipboard when the browser allows it. Otherwise it selects the code so the reader can press Ctrl+C.
function copyButton(text, pre) {
  const button = el("button", { type: "button", class: "btn" }, "Copy");
  const flash = (label) => {
    button.textContent = label;
    setTimeout(() => {
      button.textContent = "Copy";
    }, 1500);
  };
  const fallback = () => {
    selectText(pre);
    flash("Select and copy");
  };
  button.addEventListener("click", () => {
    const clip = navigator.clipboard;
    if (!clip || typeof clip.writeText !== "function") return fallback();
    clip.writeText(text).then(() => flash("Copied"), fallback);
  });
  return button;
}

/* ---------- open view from the URL ---------- */

// Returns true when the hash named a view or a sub page; other hashes are in-page anchors and keep their scroll.
function openFromHash() {
  const name = location.hash.slice(1);
  const railTab = document.getElementById(`tab-${name}`);
  if (railTab && tabs.includes(railTab)) {
    selectTab(railTab, false);
    return true;
  }
  // A link to a sub page opens its parent rail tab first, without taking focus.
  const subTab = document.getElementById(`subtab-${name}`);
  if (!subTab || !subtabs.includes(subTab)) return false;
  const panel = subTab.closest('[role="tabpanel"]');
  if (panel)
    selectTab(
      document.getElementById(panel.getAttribute("aria-labelledby")),
      false,
    );
  selectSubTab(subTab, false);
  return true;
}
openFromHash();
// Lands focus on the new view, so a keyboard user who follows a Related or Next link is not left in a hidden panel.
window.addEventListener("hashchange", () => {
  if (!openFromHash()) return;
  window.scrollTo({ top: 0 });
  document.getElementById("main").focus({ preventScroll: true });
});

/* ---------- command palette: jump to any view, path, concept, step or client ---------- */

const palette = document.getElementById("palette");
const paletteInput = document.getElementById("palette-input");
const paletteList = document.getElementById("palette-list");
const searchOpen = document.getElementById("search-open");
const tabFor = (name) => document.getElementById(`tab-${name}`);

// Brings an element into view inside its tab, opening every closed panel level on the way.
function reveal(target) {
  // Innermost panel first, then the rail panel that holds it.
  for (
    let panel = target.closest('[role="tabpanel"]');
    panel;
    panel = panel.parentElement.closest('[role="tabpanel"]')
  ) {
    const tab = document.getElementById(panel.getAttribute("aria-labelledby"));
    if (!tab) continue;
    if (tabs.includes(tab)) selectTab(tab, false);
    else if (subtabs.includes(tab)) selectSubTab(tab, false);
  }
  const details = target.closest("details");
  if (details) details.open = true;
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.scrollIntoView({ block: "start" });
  target.focus({ preventScroll: true });
}

const paletteEntrySources = [];

// Content modules register a function returning their palette entries. It runs on first open.
function registerPaletteEntries(source) {
  paletteEntrySources.push(source);
}

function buildIndex() {
  const items = tabs.map((tab) => ({
    kind: "View",
    label: tab.textContent.replace(/^\d+/, ""),
    go: () => {
      selectTab(tab);
      window.scrollTo({ top: 0 });
    },
  }));
  for (const subTab of subtabs) {
    const panel = subTab.closest('[role="tabpanel"]');
    const railTab = document.getElementById(
      panel.getAttribute("aria-labelledby"),
    );
    items.push({
      kind: "Page",
      label: `${railTab.textContent.replace(/^\d+/, "")} — ${subTab.textContent.trim()}`,
      sub: subTab.dataset.aka || "",
      go: () => {
        selectTab(railTab, false);
        selectSubTab(subTab, false);
        window.scrollTo({ top: 0 });
      },
    });
  }
  for (const source of paletteEntrySources) items.push(...source());
  return items;
}

let paletteItems = null;
let shown = [];
let active = 0;

function rank(item, words, q) {
  const label = item.label.toLowerCase();
  const hay = `${label} ${item.kind.toLowerCase()} ${(item.sub || "").toLowerCase()}`;
  if (!words.every((w) => hay.includes(w))) return -1;
  if (label.startsWith(q)) return 0;
  if (label.includes(q)) return 1;
  return words.every((w) => label.includes(w)) ? 2 : 3;
}

function renderPalette() {
  const q = paletteInput.value.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  shown = !q
    ? paletteItems.filter((item) => item.kind === "View")
    : paletteItems
        .map((item, i) => ({ item, i, r: rank(item, words, q) }))
        .filter((x) => x.r >= 0)
        .sort((a, b) => a.r - b.r || a.i - b.i)
        .slice(0, 60)
        .map((x) => x.item);
  active = 0;
  if (!shown.length) {
    paletteList.replaceChildren(
      el(
        "li",
        { class: "palette-empty", role: "presentation" },
        `Nothing matches "${paletteInput.value.trim()}". Try a path segment such as approle or kv.`,
      ),
    );
    paletteInput.removeAttribute("aria-activedescendant");
    return;
  }
  paletteList.replaceChildren(
    ...shown.map((item, i) => {
      const opt = el(
        "li",
        {
          class: "palette-opt",
          role: "option",
          id: `pal-${i}`,
          "aria-selected": "false",
        },
        el("span", { class: "label" }, item.label),
        el("span", { class: "kind" }, item.kind),
      );
      opt.addEventListener("click", () => choose(i));
      opt.addEventListener("mousemove", () => {
        if (active !== i) setActive(i);
      });
      return opt;
    }),
  );
  setActive(0);
}

function setActive(i) {
  const opts = paletteList.querySelectorAll(".palette-opt");
  if (!opts.length) return;
  active = (i + opts.length) % opts.length;
  opts.forEach((o, j) => o.setAttribute("aria-selected", String(j === active)));
  paletteInput.setAttribute("aria-activedescendant", opts[active].id);
  opts[active].scrollIntoView({ block: "nearest" });
}

function choose(i) {
  const item = shown[i];
  if (!item) return;
  palette.close();
  item.go();
}

function openPalette() {
  if (palette.open) return;
  if (!paletteItems) paletteItems = buildIndex();
  paletteInput.value = "";
  renderPalette();
  palette.showModal();
  paletteInput.focus();
}

paletteInput.addEventListener("input", renderPalette);
paletteInput.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    setActive(active + 1);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    setActive(active - 1);
  } else if (event.key === "Enter") {
    event.preventDefault();
    choose(active);
  }
});
// A click on the backdrop lands on the dialog itself.
palette.addEventListener("click", (event) => {
  if (event.target === palette) palette.close();
});

document.addEventListener("keydown", (event) => {
  const typing = event.target.closest("input, textarea, [contenteditable]");
  if (
    (event.key === "k" || event.key === "K") &&
    (event.ctrlKey || event.metaKey)
  ) {
    event.preventDefault();
    openPalette();
  } else if (event.key === "/" && !typing && !palette.open) {
    event.preventDefault();
    openPalette();
  }
});

if (/Mac|iPhone|iPad/.test(navigator.platform))
  searchOpen.querySelector("kbd").textContent = "\u2318 K";
searchOpen.addEventListener("click", openPalette);
searchOpen.hidden = false;

window.Wiring = {
  registerPaletteEntries,
  el,
  codeBlock,
  trackPre,
  tabs,
  selectTab,
  copyButton,
  reveal,
  tabFor,
};
