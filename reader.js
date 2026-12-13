const $ = (id) => document.getElementById(id);
const icons = {
  keyboard:
    '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M9 15.5h6"/>',
  moon: '<path d="M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  settings:
    '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  shrink: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  play: '<path fill="currentColor" d="M6.5 4.6q0-2 1.9-1L21 11q1.4 1 0 2L8.4 20.4q-1.9 1-1.9-1Z" stroke="none"/>',
  pause: '<path stroke-width="4.5" d="M8 5v14M16 5v14"/>',
  prev: '<path fill="currentColor" d="M18 5 8 12l10 7Z"/><path stroke-width="2.5" d="M5.5 5v14"/>',
  rewind:
    '<path d="M3.5 9a9 9 0 1 1 0 6M3 4v5h5"/><text x="12" y="16" font-family="Inter,sans-serif" font-size="9" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">10</text>',
  repeat: '<path d="M3.5 9a9 9 0 1 1 0 6M3 4v5h5"/>',
  lines: '<path d="M3 5h18M3 10h13M3 15h18M3 20h10"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
};
icons.next = '<g transform="translate(24) scale(-1 1)">' + icons.prev + "</g>";
icons.forward =
  '<g transform="translate(24) scale(-1 1)">' +
  icons.rewind.split("<text")[0] +
  "</g><text" +
  icons.rewind.split("<text")[1];
function icon(name) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    icons[name] +
    "</svg>"
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));
function setIcon(id, name, title) {
  $(id).innerHTML = icon(name);
  $(id).title = title;
}
function drawWaves() {
  let paths =
    '<defs><linearGradient id="fade"><stop stop-color="currentColor" stop-opacity=".52"/><stop offset=".52" stop-color="currentColor" stop-opacity=".22"/><stop offset=".91" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>';
  for (let i = 0; i < 32; i++) {
    const t = i / 31;
    const curve =
      "M-2 " + (108 + 67 * t) + " C86 " + (-40 + 200 * t) + " 141 " + (260 - 146 * t) + " 277 121";
    paths +=
      '<path d="' +
      curve +
      '"/><path transform="translate(1000 250) scale(-1 -1)" d="' +
      curve +
      '"/>';
  }
  $("wave").innerHTML = '<g fill="none" stroke="url(#fade)" stroke-width=".8">' + paths + "</g>";
}
drawWaves();

const samples = [
  [
    "The Art of Attention",
    `Attention is a curious thing. Right now, your eyes are resting on a single point while a whole sentence moves through it. You might have expected to chase the words across the page. Instead, they come to you.

Try letting your gaze settle on the colored letter. Feel the little pause at the end of each sentence. If the words begin to blur together, slow down a little. If your mind starts wandering, try turning the speed up.

There is a sweet spot where the mechanics of reading slip away and all that remains is the idea. It changes depending on what you read. A familiar story might fly by, while a difficult paragraph deserves a second look.

When you reach the end, take a breath. What do you remember? That question tells you more than the number on the dial.`,
  ],
  [
    "The Midnight Train",
    `At midnight the train pulled into a station that was missing from every map. A man in a yellow raincoat stepped aboard carrying a glass bowl with a single goldfish inside. He took the seat across from me and checked his watch. The fish checked its watch too.

I closed my book. There were several questions I could have asked, but the one that came out was, “Are we late?”

“Three years,” said the fish. “But we can make that up on the downhill stretch.”`,
  ],
  [
    "Notes from Orbit",
    `The first thing I lost in orbit was a teaspoon. The second was my sense of which way was up. I found the spoon a week later, suspended in the soft current of air above my pillow. The other thing never came back.

Sometimes I would turn myself upside down at the window. With the blue curve of Earth overhead, the stars looked like a lake deep enough to fall into forever. I spent a lot of quiet mornings there, stirring coffee with a spoon tied to my wrist.`,
  ],
];
let words = [],
  index = 0,
  timer,
  playing = false,
  done = false,
  weights,
  contextStart = -1;
let speed = 350,
  scale = 1,
  dark = false;
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter() : null;
const numeric = (n) => n.toLocaleString("en-US");
function tokenize(text) {
  const tokens = [];
  for (const match of text.matchAll(/\S+/gu)) {
    const token = match[0];
    if (token.length <= 32) tokens.push(token);
    else {
      // Break extremely long URLs and unspaced strings into readable pieces.
      const chars = Array.from(token);
      for (let i = 0; i < chars.length; i += 16) tokens.push(chars.slice(i, i + 16).join(""));
    }
  }
  return tokens;
}
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
function fill(el) {
  el.style.setProperty("--pct", (100 * (el.value - el.min)) / Math.max(1, el.max - el.min) + "%");
}
const storageKey = "focal." + location.pathname.replace(/index\.html$/, "") + ".";
function getStored(key) {
  try {
    return JSON.parse(localStorage.getItem(storageKey + key));
  } catch {
    return null;
  }
}
function store(key, value) {
  try {
    if (value === null) localStorage.removeItem(storageKey + key);
    else localStorage.setItem(storageKey + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
function persist(includeText = false) {
  if (!$("save").checked) return;
  if (includeText && !store("reading", { title: $("title").textContent, text: words.join(" ") })) {
    $("save").checked = false;
    store("reading", null);
    alert("This browser could not save the text. Reading will continue without saving.");
    return;
  }
  store("index", index);
}
function preferences() {
  store("options", {
    speed,
    scale,
    dark,
    smart: $("smart").checked,
    waves: $("waves").checked,
    guides: $("guides").checked,
    collapsed: $("excerpt").hidden,
  });
}
function applyDisplay() {
  document.body.classList.toggle("dark", dark);
  document.body.classList.toggle("no-wave", !$("waves").checked);
  document.body.classList.toggle("no-guide", !$("guides").checked);
  setIcon("theme", dark ? "sun" : "moon", dark ? "Light mode" : "Dark mode");
  $("contextBtn").setAttribute("aria-expanded", !$("excerpt").hidden);
  preferences();
}

function loadText(title, text, at = 0) {
  const list = tokenize(text);
  if (!list.length) throw Error("No readable text found. Try a different document.");
  pause();
  words = list;
  $("title").textContent = title;
  $("seek").max = words.length - 1;
  $("seek").disabled = words.length === 1;
  index = clamp(at, 0, words.length - 1);
  weights = new Float64Array(words.length + 1);
  for (let i = words.length - 1; i >= 0; i--) {
    const clean = words[i].replace(/["'”’»)\]]+$/u, "");
    const extra = /[.!?…]$/.test(clean) ? 1.2 : /[,;:—]$/.test(clean) ? 0.55 : 0;
    weights[i] = weights[i + 1] + 1 + extra + (clean.length > 9 ? 0.35 : 0);
  }
  done = false;
  contextStart = -1;
  paint();
  updatePlayer();
  persist(true);
}

// Center only the highlighted grapheme. Both neighbors extend out of flow.
function paintWord() {
  const value = words[index];
  const chars =
    segmenter && /[^\x00-\x7f]/.test(value)
      ? Array.from(segmenter.segment(value), (item) => item.segment)
      : Array.from(value);
  const letters = [];
  chars.forEach((c, i) => {
    if (/[\p{L}\p{N}]/u.test(c)) letters.push(i);
  });
  const pivot = letters[Math.floor(letters.length * 0.4)] ?? Math.floor(chars.length / 2);
  $("start").textContent = chars.slice(0, pivot).join("");
  $("pivot").textContent = chars[pivot];
  $("end").textContent = chars.slice(pivot + 1).join("");
  fit();
}
function fit() {
  const width = $("stage").clientWidth,
    height = $("stage").clientHeight;
  const word = $("word");
  word.style.fontSize = Math.min(88 * scale, width * 0.137 * scale, height * 0.32) + "px";
  word.style.transform = "";
  const half = Math.max($("start").offsetWidth, $("end").offsetWidth) + $("pivot").offsetWidth / 2;
  if (half > width / 2 - 12) word.style.transform = "scale(" + (width / 2 - 12) / half + ")";
}
new ResizeObserver(fit).observe($("stage"));
document.fonts.ready.then(fit);

function paintContext() {
  if ($("excerpt").hidden) return;
  const count = window.innerWidth <= 600 ? 24 : 46;
  const start = Math.min(
    Math.max(0, words.length - count),
    Math.max(0, Math.floor(index / (count / 2)) * (count / 2) - Math.floor(count / 4)),
  );
  const area = $("excerpt");
  if (contextStart !== start || area.dataset.count !== String(count)) {
    area.replaceChildren();
    contextStart = start;
    area.dataset.count = count;
    if (start) area.append("… ");
    words.slice(start, start + count).forEach((word, i) => {
      const btn = document.createElement("button");
      btn.textContent = word;
      btn.tabIndex = -1;
      btn.onclick = () => jump(start + i);
      area.append(btn, " ");
    });
    if (start + count < words.length) area.append("…");
  }
  area.querySelector(".current")?.classList.remove("current");
  area.children[index - start].classList.add("current");
}
function statusLine() {
  const units = $("smart").checked ? weights[index] : words.length - index;
  const seconds = done ? 0 : Math.ceil((units * 60) / speed);
  const time = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  $("remaining").innerHTML = icon("clock") + (done ? "Finished" : time + " left");
  $("speed").textContent = speed;
  $("slower").disabled = speed <= 50;
  $("faster").disabled = speed >= 1200;
}
function paint() {
  paintWord();
  paintContext();
  $("position").innerHTML =
    "<strong>" +
    numeric(index + 1) +
    "</strong> / " +
    numeric(words.length) +
    (words.length === 1 ? " word" : " words");
  $("seek").value = index;
  fill($("seek"));
  $("back").disabled = $("prev").disabled = index === 0;
  $("next").disabled = $("forward").disabled = index === words.length - 1;
  statusLine();
}
function updatePlayer() {
  setIcon(
    "play",
    playing ? "pause" : done ? "repeat" : "play",
    playing ? "Pause" : done ? "Replay" : "Play",
  );
}
function pause() {
  clearTimeout(timer);
  if (playing) persist();
  playing = false;
  updatePlayer();
}
function schedule(renderTime = 0) {
  clearTimeout(timer);
  if (!playing) return;
  const factor = $("smart").checked ? weights[index] - weights[index + 1] : 1;
  timer = setTimeout(
    () => {
      if (index === words.length - 1) {
        done = true;
        pause();
        statusLine();
      } else {
        const startTime = performance.now();
        index++;
        paint();
        schedule(performance.now() - startTime);
      }
    },
    Math.max(16, (60000 / speed) * factor - renderTime),
  );
}
function toggle() {
  if (playing) return pause();
  if (done) jump(0);
  playing = true;
  updatePlayer();
  schedule();
}
function jump(at) {
  pause();
  index = clamp(at, 0, words.length - 1);
  done = false;
  paint();
  updatePlayer();
  persist();
}
function setSpeed(value) {
  speed = clamp(value, 50, 1200);
  $("wpm").value = speed;
  $("wpmValue").textContent = speed + " WPM";
  fill($("wpm"));
  statusLine();
  preferences();
  schedule();
}

const panels = {
  importPane: "Import text",
  prefs: "Reading settings",
  samples: "Sample readings",
  shortcuts: "Keyboard shortcuts",
};
let request = 0;
function openPanel(id) {
  pause();
  $("heading").textContent = panels[id];
  Object.keys(panels).forEach((key) => ($(key).hidden = key !== id));
  $("message").textContent = "";
  $("modal").showModal();
}
$("modal").onclose = () => {
  request++;
  $("drop").disabled = $("load").disabled = false;
};
$("modal").onclick = (e) => {
  const rect = $("modal").getBoundingClientRect();
  if (
    e.target === $("modal") &&
    (e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom)
  )
    $("modal").close();
};
$("close").onclick = () => $("modal").close();
$("keys").onclick = () => openPanel("shortcuts");
$("library").onclick = () => openPanel("samples");
for (const [title, text] of samples) {
  const btn = document.createElement("button");
  const meta = document.createElement("small");
  meta.textContent = tokenize(text).length + " words";
  btn.append(title, meta);
  btn.onclick = () => {
    loadText(title, text);
    $("modal").close();
  };
  $("samples").append(btn);
}
$("add").onclick = () => openPanel("importPane");
$("settings").onclick = $("rate").onclick = () => openPanel("prefs");
$("theme").onclick = () => {
  dark = !dark;
  applyDisplay();
};
$("focus").onclick = () => {
  const active = document.body.classList.toggle("focused");
  setIcon("focus", active ? "shrink" : "expand", active ? "Exit focus mode" : "Focus mode");
  window.scrollTo(0, 0);
};
$("contextBtn").onclick = () => {
  $("excerpt").hidden = !$("excerpt").hidden;
  applyDisplay();
  paintContext();
};
$("waves").onchange = $("guides").onchange = applyDisplay;
$("save").onchange = () => {
  if ($("save").checked) persist(true);
  else {
    store("reading", null);
    store("index", null);
  }
};
$("smart").onchange = () => {
  statusLine();
  preferences();
  schedule();
};
$("size").oninput = () => {
  scale = $("size").value / 100;
  $("sizeValue").textContent = $("size").value + "%";
  fill($("size"));
  fit();
  preferences();
};
$("wpm").oninput = () => setSpeed(Number($("wpm").value));
$("slower").onclick = () => setSpeed(speed - 25);
$("faster").onclick = () => setSpeed(speed + 25);
$("seek").oninput = () => jump(Number($("seek").value));
$("play").onclick = $("stage").onclick = toggle;
$("prev").onclick = () => jump(index - 1);
$("next").onclick = () => jump(index + 1);
$("back").onclick = () => jump(index - 10);
$("forward").onclick = () => jump(index + 10);
$("paste").oninput = () => {
  $("count").textContent = $("paste").value.trim()
    ? numeric(tokenize($("paste").value).length) + " words"
    : "Files stay on this device.";
};
$("load").onclick = () => {
  const text = $("paste").value;
  if (!text.trim()) {
    $("message").textContent = "Paste some text or choose a file first.";
    return;
  }
  const preview = tokenize(text.slice(0, 180));
  loadText(preview.slice(0, 6).join(" ") + (preview.length > 6 ? "…" : ""), text);
  $("paste").value = "";
  $("paste").oninput();
  $("modal").close();
};
async function importFile(file) {
  if (!file) return;
  if (!$("modal").open || $("importPane").hidden) openPanel("importPane");
  const id = ++request;
  $("message").textContent = "Reading " + file.name + "…";
  $("drop").disabled = $("load").disabled = true;
  try {
    const text = await readDocument(file);
    if (request !== id || !$("modal").open) return;
    loadText(file.name, text);
    $("modal").close();
  } catch (error) {
    if (request === id) $("message").textContent = error.message || "Could not read this file.";
  } finally {
    if (request === id) $("drop").disabled = $("load").disabled = false;
  }
}
$("drop").onclick = () => $("file").click();
$("file").onchange = () => {
  importFile($("file").files[0]);
  $("file").value = "";
};
document.addEventListener("dragover", (e) => {
  if (e.dataTransfer.types.includes("Files")) e.preventDefault();
});
document.addEventListener("drop", (e) => {
  if (e.dataTransfer.files.length) {
    e.preventDefault();
    importFile(e.dataTransfer.files[0]);
  }
});
let keyboardNavigation = false;
document.addEventListener("pointerdown", () => {
  keyboardNavigation = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Tab") keyboardNavigation = true;
  if ($("modal").open || e.ctrlKey || e.metaKey || e.altKey) return;
  const step = e.shiftKey ? 10 : 1;
  const keys = {
    " ": toggle,
    arrowleft: () => jump(index - step),
    arrowright: () => jump(index + step),
    arrowup: () => setSpeed(speed + 25),
    arrowdown: () => setSpeed(speed - 25),
    home: () => jump(0),
    f: $("focus").onclick,
    i: $("add").onclick,
    escape: () => {
      if (document.body.classList.contains("focused")) $("focus").onclick();
    },
  };
  const key = e.key.toLowerCase();
  if (!Object.hasOwn(keys, key)) return;
  if (key === " " && keyboardNavigation && e.target.matches("button,input[type=checkbox]")) return;
  e.preventDefault();
  if (!e.repeat || key.startsWith("arrow")) keys[key]();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("pagehide", pause);
window.addEventListener("resize", paintContext);
const options = getStored("options") || {};
dark = options.dark ?? false;
speed = options.speed ?? 350;
scale = options.scale ?? 1;
for (const id of ["smart", "waves", "guides"]) $(id).checked = options[id] ?? true;
$("excerpt").hidden = options.collapsed ?? false;
const saved = getStored("reading");
$("save").checked = !!saved;
if (saved?.text) loadText(saved.title, saved.text, getStored("index") || 0);
else loadText(...samples[0]);
$("size").value = Math.round(scale * 100);
$("size").oninput();
setSpeed(speed);
applyDisplay();
