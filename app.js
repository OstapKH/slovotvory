{
const D = window.DATA;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SHORT = { esum: "ЕСУМ", drul: "Друль, 2020", vyd: "Видайчук, 2025", karp: "Карпіловська, 2016", protsyk: "Процик, 2021", sova: "Сова, 2018", sova2022: "Сова, 2022", karatnyk: "Каратник, 2023", vokal: "Вокальчук та ін., 2022", holub: "Голуб", ohienko: "Огієнко", khomych: "Хомич, 2016", koloiz: "Колоїз, 2009", hroniky: "популярна добірка" };
const LBL = { yes: "Підтверджено", part: "Приписують, але доказів мало", no: "Міф" };

// Нумерація джерел для списку внизу
const srcIds = Object.keys(D.sources);
const num = Object.fromEntries(srcIds.map((k, i) => [k, i + 1]));

const WORDLINK = {
  esum: ["ЕСУМ", "https://goroh.pp.ua/Етимологія/"],
  sum: ["СУМ", "https://sum.in.ua/s/"],
  sum20: ["СУМ-20", "https://goroh.pp.ua/Тлумачення/"]
};
// Запис джерела: "ключ", "ключ:сторінка" або "esum:слово" / "sum:слово" / "sum20:слово"
function srcLinks(list) {
  return list.map(s => {
    const i = s.indexOf(":");
    const k = i < 0 ? s : s.slice(0, i), rest = i < 0 ? "" : s.slice(i + 1);
    if (WORDLINK[k] && rest) {
      return `<a href="${esc(WORDLINK[k][1] + encodeURIComponent(rest))}">${WORDLINK[k][0]}: ${esc(rest)}</a>`;
    }
    const x = D.sources[k];
    const lbl = x.a || SHORT[k] || k;
    return `<a href="${esc(x.u)}" title="${esc(x.t)}">[${num[k]}] ${esc(lbl)}${rest ? ", с. " + esc(rest) : ""}</a>`;
  }).join("");
}

// Плоский список усіх слів
const all = [];
D.writers.forEach(wr => wr.words.forEach((w, i) => all.push({ wr, w, id: `${wr.id}-${i}` })));

// Плакат зі словами: спершу підтверджені
const order = { yes: 0, part: 1, no: 2 };
$("poster").innerHTML = all
  .flatMap(x => x.w.w.split(", ").map(t => ({ t, v: x.w.v, id: x.id })))
  .sort((a, b) => order[a.v] - order[b.v])
  .map(x => `<a class="${x.v}" href="#${x.id}" title="${esc(LBL[x.v])}">${esc(x.t)}</a>`).join("");

// Підсумок
const cnt = v => all.filter(x => x.w.v === v).reduce((n, x) => n + x.w.w.split(", ").length, 0);
const total = cnt("yes") + cnt("part") + cnt("no");
$("lead").textContent = `Перевірено ${total} слів, які приписують ${D.writers.length} авторам. Доказ, що слово створив саме цей автор, знайшовся лише для ${cnt("yes")}. Ще ${cnt("part")} лишаються під питанням: їх приписують без доказів або джерела суперечать одне одному. А ${cnt("no")} — міфи: етимологічний словник показує їх давнішими.`;
$("tally").innerHTML = ["yes", "part", "no"].map(v =>
  `<div class="bar ${v}"><span class="k ${v}">${LBL[v]}</span><span class="t"><i style="width:${(cnt(v) / total * 100).toFixed(1)}%"></i></span><b>${cnt(v)}</b></div>`).join("");

// Вибір письменника
$("w").insertAdjacentHTML("beforeend", D.writers.map(w => `<option value="${esc(w.id)}">${esc(w.n)}</option>`).join(""));

let V = "all";
function render() {
  const q = $("q").value.trim().toLowerCase();
  const wid = $("w").value;
  let shown = 0;
  const html = D.writers.filter(wr => !wid || wr.id === wid).map(wr => {
    const nameHit = q && wr.n.toLowerCase().includes(q);
    const items = wr.words.map((w, i) => ({ w, id: `${wr.id}-${i}` })).filter(({ w }) =>
      (V === "all" || w.v === V) &&
      (!q || nameHit || (w.w + " " + w.m).toLowerCase().includes(q)));
    if (!items.length) return "";
    shown += items.length;
    return `<article class="writer" id="${esc(wr.id)}">
      <header><h2>${esc(wr.n)}</h2><span class="yrs">${esc(wr.y)}</span></header>
      <p class="note">${esc(wr.note)}</p>${wr.ns ? `<div class="src">${srcLinks(wr.ns)}</div>` : ""}
      <ul class="words">${items.map(({ w, id }) => `
        <li class="word ${w.v}" id="${id}">
          <div class="top"><h3>${esc(w.w)}</h3><span class="m">${esc(w.m)}</span><span class="k ${w.v}">${LBL[w.v]}</span>${w.g ? `<span class="g">${esc(w.g)}</span>` : ""}</div>
          <p>${esc(w.e)}</p>
          <div class="src">${srcLinks(w.s)}</div>
        </li>`).join("")}</ul>
    </article>`;
  }).join("");
  $("list").innerHTML = html || `<p class="empty">Нічого не знайдено. Спробуйте інше слово або скиньте фільтри.</p>`;
  $("count").textContent = `Показано записів: ${shown} з ${all.length}`;
}

$("q").addEventListener("input", render);
$("w").addEventListener("change", render);
$("chips").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  V = b.dataset.v;
  for (const x of $("chips").children) x.setAttribute("aria-pressed", x === b);
  render();
});

// Клік на плакаті: скинути фільтри, щоб слово було видно
$("poster").addEventListener("click", () => {
  $("q").value = ""; $("w").value = ""; V = "all";
  for (const x of $("chips").children) x.setAttribute("aria-pressed", x.dataset.v === "all");
  render();
});

$("srclist").innerHTML = srcIds.map(k =>
  `<li id="src-${k}">${esc(D.sources[k].t)}. <a href="${esc(D.sources[k].u)}">${esc(D.sources[k].u)}</a></li>`).join("");
// На телефоні плакат згорнутий: кнопка розгортає всі слова
$("more").addEventListener("click", e => {
  const open = $("poster").classList.toggle("open");
  e.currentTarget.setAttribute("aria-expanded", open);
  e.currentTarget.textContent = open ? "Згорнути" : "Показати всі слова";
});

render();
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
