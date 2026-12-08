/* HUE by VIVID · front end */
"use strict";
const S = {D: null, me: null, tok: localStorage.getItem("hue-token") || "", feedTab: "artist"};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const app = $("#app");

async function api(path, o = {}) {
  const h = {...(o.headers || {})};
  if (S.tok) h.Authorization = "Bearer " + S.tok;
  if (o.body && !(o.body instanceof Blob) && !h["Content-Type"]) h["Content-Type"] = "application/json";
  const r = await fetch(S.D.api.replace(/\/$/, "") + path, {...o, headers: h});
  const j = await r.json().catch(() => ({error: "HUE didn't answer. Try again in a moment."}));
  if (!r.ok) throw new Error(j.error || "Something went wrong.");
  return j;
}
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2600); }
const artist = slug => (S.D.artists || []).find(a => a.slug === slug);
const plain = t => String(t || "").replace(/<a?:(\w+):\d+>/g, "").replace(/<[#@][&!]?\d+>/g, "").replace(/^-# /gm, "").replace(/\|\|[\s\S]*?\|\|/g, "").replace(/[*_~`>#|]/g, "").replace(/[ \t]+/g, " ").trim();
const isStaff = a => a.kind === "staff" || /\b(ceo|founder|co-founder|producer|director|manager|secretary|staff|executive|chairman|president|officer)\b/i.test(a.position || "");
const artistsOnly = () => (S.D.artists || []).filter(a => !a.hidden && !isStaff(a)), staffOnly = () => (S.D.artists || []).filter(a => !a.hidden && isStaff(a));
const space = id => (S.D.spaces || []).find(s => s.id === id);
const spaceName = s => s ? s.name.replace(/^\[weverse\]\s*/i, "") : "";
const initials = n => String(n || "?").split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
const COLORS = ["#8A2042", "#5B0679", "#4E1F8A", "#7A0035", "#D4416E"];
const tint = n => COLORS[[...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
function av(name, img, cls = "") { return `<span class="av ${cls}" style="background:${tint(name)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : ""}${img ? "" : esc(initials(name))}</span>`; }
function ago(ts) {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return "just now"; if (s < 3600) return Math.floor(s / 60) + "m ago"; if (s < 86400) return Math.floor(s / 3600) + "h ago";
  if (s < 7 * 86400) return Math.floor(s / 86400) + "d ago";
  return new Date(ts).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: new Date(ts).getFullYear() === new Date().getFullYear() ? undefined : "numeric"});
}
// Discord-flavoured text -> safe HTML
function md(t) {
  const keep = [], put = html => `\u0000${keep.push(html) - 1}\u0000`;
  let h = esc(t);
  h = h.replace(/&lt;(a?):(\w+):(\d+)&gt;/g, (_, a, n, id) => put(`<img class="emo" alt=":${n}:" src="https://cdn.discordapp.com/emojis/${id}.${a ? "gif" : "png"}?size=48">`));
  h = h.replace(/&lt;#(\d+)&gt;/g, () => put(`<span class="ment">#channel</span>`)).replace(/&lt;@&amp;?!?(\d+)&gt;/g, () => put(`<span class="ment">@member</span>`));
  h = h.replace(/(https?:\/\/[^\s<]+[^\s<.,!?)])/g, u => put(`<a href="${u}" target="_blank" rel="noopener">${u}</a>`));
  h = h.replace(/`([^`\n]+)`/g, (_, c) => put(`<code>${c}</code>`));
  h = h.replace(/\|\|([\s\S]+?)\|\|/g, '<button class="spoil" type="button" aria-label="Show hidden text">$1</button>');
  h = h.replace(/\*\*([\s\S]+?)\*\*/g, "<b>$1</b>").replace(/__([\s\S]+?)__/g, "<u>$1</u>").replace(/(^|[^\w*])\*([^*\n]+?)\*(?!\w)/g, "$1<i>$2</i>")
    .replace(/(^|[\s(])_([^_\n]+?)_(?=[\s.,!?)]|$)/g, "$1<i>$2</i>").replace(/~~([\s\S]+?)~~/g, "<s>$1</s>");
  h = h.split("\n").map(l => /^#{1,3} /.test(l) ? `<b class="mdh">${l.replace(/^#{1,3} /, "")}</b>` : /^-# /.test(l) ? `<small class="mds">${l.slice(3)}</small>` : l).join("\n");
  h = h.split("\n").map(l => l.startsWith("&gt; ") ? `<blockquote>${l.slice(5)}</blockquote>` : l).join("\n").replace(/<\/blockquote>\n<blockquote>/g, "<br>");
  h = h.replace(/\n/g, "<br>").replace(/(<\/b>|<\/small>)<br>/g, "$1");
  return h.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[+i]);
}
const ICON = {heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>', share: '<svg viewBox="0 0 24 24"><path d="M4 12v7h16v-7M12 3v12M7 8l5-5 5 5"/></svg>'};

function postCard(p, full = false) {
  const a = p.artist && artist(p.artist), sp = space(p.space);
  const role = a ? (a.position || "") : p.kind === "fan" ? "Fan" : "";
  const where = p.section === "weverse" && sp ? spaceName(sp) : p.section === "notice" ? "VIVID Notice" : p.section === "release" ? "Release" : p.section === "live" ? "Live" : "";
  const name = a ? a.name : p.author, img = p.avatar || (a && a.image) || "";
  const m = p.media || [];
  const text = p.text || "", tr = text.match(/\n*\|\|([\s\S]+)\|\|\s*$/), body = tr && /translat/i.test(text.slice(Math.max(0, tr.index - 40), tr.index + 2)) ? text.slice(0, tr.index) : text;
  return `<article class="post${p.section === "notice" ? " notice" : ""}" data-id="${esc(p.id)}"><div class="post-in">
    <div class="post-hd">${a ? `<a href="#/a/${esc(a.slug)}" tabindex="-1">${av(name, img)}</a>` : av(name, img)}
      <div class="who2"><div>${a ? `<a href="#/a/${esc(a.slug)}" style="color:inherit;text-decoration:none"><b>${esc(name)}</b></a>` : `<b>${esc(name)}</b>`} ${role ? `<span class="role">· ${esc(role)}</span>` : ""}</div>
        <div class="meta">${where ? (sp && p.section === "weverse" ? `<a href="#/s/${esc(sp.id)}" style="color:inherit">${esc(where)}</a>` : esc(where)) + " · " : ""}${ago(p.ts)}${p.edited ? " · edited" : ""}</div></div>
      ${p.src === "discord" ? `<span class="chip" title="Posted in the VIVID Discord">from Discord</span>` : p.synced ? `<span class="chip" title="Also posted in the VIVID Discord">on Discord</span>` : ""}</div>
    ${p.title ? `<h2 class="post-title">${esc(p.title)}</h2>` : ""}
    ${body.trim() ? `<div class="post-body">${md(body.trim())}</div>` : ""}
    ${tr && body !== text ? `<button class="trans" type="button" aria-expanded="false">See translation</button><div class="trans-t" hidden>${md(tr[1])}</div>` : ""}
    ${m.length ? `<div class="media n${Math.min(4, m.length)}">${m.slice(0, 4).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Picture from ${esc(name)}" loading="lazy"></a>`).join("")}</div>` : ""}
    <div class="post-ft"><button type="button" class="like${p.liked ? " liked" : ""}" aria-pressed="${p.liked}" aria-label="Like">${ICON.heart}<span>${p.likes || 0}</span></button>
      <a href="#/p/${esc(p.id)}" aria-label="Comments">${ICON.chat}<span>${p.comments || 0}</span></a>
      <button type="button" class="share" aria-label="Copy link">${ICON.share}</button>
      ${full && (p.mine || (S.me && S.me.staff)) ? `<button type="button" class="rm" style="margin-left:auto">Remove</button>` : ""}</div>
  </div></article>`;
}
// clicks inside posts (likes, spoilers, translations, sharing)
document.addEventListener("click", async e => {
  const sp = e.target.closest(".spoil"); if (sp) { sp.classList.toggle("open"); return; }
  const tr = e.target.closest(".trans"); if (tr) { const t = tr.nextElementSibling; t.hidden = !t.hidden; tr.setAttribute("aria-expanded", !t.hidden); tr.textContent = t.hidden ? "See translation" : "Hide translation"; return; }
  const post = e.target.closest(".post"); if (!post) return;
  const id = post.dataset.id;
  if (e.target.closest(".like")) {
    if (!S.me) return toast("Sign in with Discord to like posts.");
    const b = e.target.closest(".like");
    try { const r = await api("/like", {method: "POST", body: JSON.stringify({id})}); b.classList.toggle("liked", r.liked); b.setAttribute("aria-pressed", r.liked); b.querySelector("span").textContent = r.likes; }
    catch (err) { toast(err.message); }
  } else if (e.target.closest(".share")) {
    const u = location.href.split("#")[0] + "#/p/" + id;
    try { await navigator.clipboard.writeText(u); toast("Link copied."); } catch { prompt("Copy this link:", u); }
  } else if (e.target.closest(".rm")) {
    if (!confirm("Remove this post from HUE and Discord?")) return;
    try { await api("/remove", {method: "POST", body: JSON.stringify({id})}); toast("Post removed."); location.hash = "#/"; } catch (err) { toast(err.message); }
  }
});

// ---------------------------------------------------------------- feeds
async function feedInto(el, q, empty) {
  el.innerHTML = `<div class="skel"></div><div class="skel"></div>`;
  let last = 9e15, done = false;
  const load = async () => {
    const r = await api(`/feed?${new URLSearchParams({...q, before: last, limit: 15})}`);
    el.querySelector(".skel") && (el.innerHTML = "");
    el.querySelector(".more")?.remove();
    if (!r.posts.length && last === 9e15) { el.innerHTML = `<div class="panel empty">${empty}</div>`; return; }
    el.insertAdjacentHTML("beforeend", r.posts.map(p => postCard(p)).join(""));
    if (r.posts.length) last = r.posts[r.posts.length - 1].ts;
    done = r.posts.length < 15;
    if (!done) { el.insertAdjacentHTML("beforeend", `<button class="btn ghost more" type="button">Show older posts</button>`); el.querySelector(".more").onclick = load; }
  };
  try { await load(); } catch (e) { el.innerHTML = `<div class="panel empty"><b>Couldn't load posts</b>${esc(e.message)}</div>`; }
}
function artistsCol() {
  const row = a => `<a href="#/a/${esc(a.slug)}">${av(a.name, a.image)}<span><b>${esc(a.name)}</b><small>${esc(a.position || a.label || "")}</small></span></a>`;
  const list = artistsOnly(), staff = staffOnly();
  return `<div class="panel"><h2 class="h">Artists</h2><div class="alist">${list.slice(0, 12).map(row).join("") || `<p class="sub" style="margin:4px 8px">No one has debuted yet.</p>`}
    ${list.length > 12 ? `<a href="#/artists"><span><b>All ${list.length} artists</b></span></a>` : ""}</div>
    ${staff.length ? `<h2 class="h" style="margin-top:18px;font-size:16px">The label</h2><div class="alist">${staff.map(row).join("")}</div>` : ""}</div>`;
}
function stories() {
  const list = [...artistsOnly(), ...staffOnly()].slice(0, 24);
  return `<div class="stories" aria-label="Artists">${list.map(a => `<a class="story" href="#/a/${esc(a.slug)}"><span class="ring">${av(a.name, a.image)}</span><span>${esc(a.name.split(" ").slice(-1)[0])}</span></a>`).join("")}</div>`;
}
async function sideCol(el) {
  el.innerHTML = `<div id="livebox"></div><div class="panel upcoming"><h2 class="h">Releases</h2><div class="upc" id="upc"><span class="sub">Loading…</span></div></div>
    <div class="panel syncnote-p"><p class="syncnote" style="margin:0"><b>Synced with Discord.</b> Posts in VIVID's Weverse, live, release and notice channels appear here as they're sent.</p></div>`;
  try { const r = await api("/live"); if (r.live) { const a = artist(r.live.artist);
    $("#livebox", el).innerHTML = `<div class="livecard"><div class="eyebrow"><i class="dot"></i>Live now</div><h3>${esc(a ? a.name : r.live.author)} is live</h3><p>${esc(plain(r.live.text).slice(0, 90))}</p><a class="btn silver" href="#/live">Join the live</a></div>`; } } catch {}
  try { const r = await api("/feed?section=release&limit=4"); $("#upc", el).innerHTML = r.posts.length ? r.posts.map(p => `<a href="#/p/${esc(p.id)}"><i${p.media[0] ? ` style="background-image:url('${esc(p.media[0])}')"` : ""}></i><span><b>${esc(plain(p.title || (p.text || "").split("\n").find(l => plain(l)) || "").slice(0, 50) || "New release")}</b><small>${esc(p.author)} · ${ago(p.ts)}</small></span></a>`).join("") : `<span class="sub">Nothing out yet.</span>`; } catch { $("#upc", el).innerHTML = `<span class="sub">Couldn't load releases.</span>`; }
}

// ---------------------------------------------------------------- pages
async function pgHome() {
  const [n, wv, rel, live] = await Promise.all([api("/feed?section=notice&limit=3").catch(() => ({posts: []})), api("/feed?section=weverse&kind=artist&limit=6").catch(() => ({posts: []})),
    api("/feed?section=release&limit=6").catch(() => ({posts: []})), api("/live").catch(() => ({live: null}))]);
  const top = n.posts[0], comms = (S.D.spaces || []).filter(s => s.section === "weverse"), people = [...artistsOnly(), ...staffOnly()];
  const firstLine = p => plain(p.title || (p.text || "").split("\n").find(l => plain(l)) || "");
  const slides = [
    top && {eyebrow: `From the label · ${top.author}`, title: firstLine(top).slice(0, 70), text: (top.text || "").split("\n").map(plain).filter(Boolean).slice(top.title ? 0 : 1).join(" · ").slice(0, 170), href: `#/p/${top.id}`, cta: "Read the notice", img: top.media[0]},
    rel.posts[0] && {eyebrow: "New release", title: firstLine(rel.posts[0]).slice(0, 70), text: rel.posts[0].author, href: `#/p/${rel.posts[0].id}`, cta: "See the release", img: rel.posts[0].media[0]},
    {eyebrow: "Welcome to HUE", title: "Live in colour.", text: "Posts, lives, releases and notices from VIVID's artists, straight from the server. Sign in with Discord to join in.", href: S.me ? "#/feed" : "#/signin", cta: S.me ? "Open your feed" : "Sign in with Discord"},
  ].filter(Boolean);
  app.innerHTML = `<section class="hero hh"><div class="hero-in">
      <div class="hh-slides" id="hhs">${slides.map((x, i) => `<div class="hh-slide${i ? "" : " on"}" ${i ? 'aria-hidden="true"' : ""}><div class="hero-txt"><div class="eyebrow">${esc(x.eyebrow)}</div><h1>${esc(x.title)}</h1>${x.text ? `<p>${esc(x.text)}</p>` : ""}
        <div class="acts"><a class="btn silver" href="${esc(x.href)}">${esc(x.cta)}</a>${i === 0 && S.D.discord ? `<a class="btn line" href="${esc(S.D.discord)}" target="_blank" rel="noopener">Join the Discord</a>` : ""}</div></div></div>`).join("")}</div>
      <img class="hero-img" src="${esc(slides[0].img || "vivid-ent.jpg")}" alt="" id="hhi">
      ${slides.length > 1 ? `<div class="hh-dots" role="tablist" aria-label="Featured">${slides.map((x, i) => `<button type="button" role="tab" aria-label="${esc(x.eyebrow)}" aria-selected="${!i}" data-i="${i}"></button>`).join("")}</div>` : ""}</div></section>
    ${live.live ? `<a class="livebar" href="#/live"><i class="dot"></i><b>${esc((artist(live.live.artist) || {}).name || live.live.author)} is live</b><span>${esc(plain(live.live.text).slice(0, 80))}</span><em>Join</em></a>` : ""}
    <section class="hsec"><div class="hsec-h"><h2 class="h">Communities</h2><a href="#/artists">See all</a></div>
      ${comms.length ? `<div class="hrow">${comms.map(s => `<a class="comm" href="#/s/${esc(s.id)}"><span class="comm-ph">${s.image ? `<img src="${esc(s.image)}" alt="">` : esc(initials(spaceName(s)))}</span><b>${esc(spaceName(s))}</b><small>${s.kind === "solo" ? "Soloist" : "Group"}</small></a>`).join("")}</div>`
        : `<div class="panel empty"><b>No communities yet</b>Each group and soloist gets one when their [WEVERSE] thread opens in the server.</div>`}</section>
    <section class="hsec"><div class="hsec-h"><h2 class="h">Latest from artists</h2><a href="#/feed">Open the feed</a></div>
      ${wv.posts.length ? `<div class="hrow">${wv.posts.map(p => { const a = artist(p.artist) || {name: p.author}; return `<a class="mini" href="#/p/${esc(p.id)}">${p.media[0] ? `<span class="mini-ph" style="background-image:url('${esc(p.media[0])}')"></span>` : ""}<span class="mini-hd">${av(a.name, p.avatar || a.image)}<span><b>${esc(a.name)}</b><small>${ago(p.ts)}</small></span></span><span class="mini-tx">${esc(firstLine({text: (p.text || "").replace(/^\*[\d.]+\*\n/, "")}).slice(0, 140))}</span><span class="mini-ft">♡ ${p.likes} · ${p.comments} comments</span></a>`; }).join("")}</div>`
        : `<div class="panel empty"><b>Nothing yet</b>Artist posts from the Weverse threads show up here.</div>`}</section>
    <div class="hgrid"><section class="hsec"><div class="hsec-h"><h2 class="h">Releases</h2><a href="#/releases">All releases</a></div>
        <div class="panel"><div class="upc">${rel.posts.length ? rel.posts.slice(0, 5).map(p => `<a href="#/p/${esc(p.id)}"><i${p.media[0] ? ` style="background-image:url('${esc(p.media[0])}')"` : ""}></i><span><b>${esc(firstLine(p).slice(0, 60) || "New release")}</b><small>${esc(p.author)} · ${ago(p.ts)}</small></span></a>`).join("") : `<span class="sub">Teasers, debuts and comebacks appear here.</span>`}</div></div></section>
      <section class="hsec"><div class="hsec-h"><h2 class="h">Notices</h2><a href="#/notices">All notices</a></div>
        <div class="panel"><div class="upc">${n.posts.length ? n.posts.map(p => `<a href="#/p/${esc(p.id)}"><i class="ntc"></i><span><b>${esc(firstLine(p).slice(0, 60) || "Notice")}</b><small>${esc(p.author)} · ${ago(p.ts)}</small></span></a>`).join("") : `<span class="sub">Nothing from the label yet.</span>`}</div></div></section></div>
    ${people.length ? `<section class="hsec"><div class="hsec-h"><h2 class="h">At VIVID</h2><a href="#/artists">Everyone</a></div><div class="hrow ppl">${people.map(a => `<a class="story" href="#/a/${esc(a.slug)}"><span class="ring">${av(a.name, a.image)}</span><span>${esc(a.name)}</span></a>`).join("")}</div></section>` : ""}`;
  const sl = $$(".hh-slide"), dots = $$(".hh-dots button");
  let cur = 0;
  const show = i => { cur = i; sl.forEach((x, k) => { x.classList.toggle("on", k === i); x.setAttribute("aria-hidden", k !== i); }); dots.forEach((d, k) => d.setAttribute("aria-selected", k === i)); $("#hhi").src = slides[i].img || "vivid-ent.jpg"; };
  dots.forEach(d => d.onclick = () => { show(+d.dataset.i); clearInterval(pgHome.t); });
  clearInterval(pgHome.t);
  if (sl.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) pgHome.t = setInterval(() => { if (!document.contains(sl[0])) return clearInterval(pgHome.t); show((cur + 1) % sl.length); }, 7000);
}
async function pgFeed() {
  app.innerHTML = `<h1 class="sr">Feed</h1>
    <div class="cols"><aside class="col-l">${artistsCol()}</aside>
      <section class="col-m">${stories()}
        <a class="panel compose" href="#/write">${S.me ? av(S.me.user.name, S.me.user.avatar) : av("You", "")}<span class="fake">Post to an artist's community, or post as your OC</span></a>
        <div class="tabs" role="tablist"><button class="tab" data-t="artist" role="tab">Artists</button><button class="tab" data-t="fan" role="tab">Fans</button><button class="tab" data-t="media" role="tab">Media</button><button class="tab" data-t="notice" role="tab">Notices</button></div>
        <div id="feed" style="display:flex;flex-direction:column;gap:14px"></div></section>
      <aside class="col-r" id="side"></aside></div>`;
  const go = t => { S.feedTab = t; $$(".tab").forEach(b => { b.classList.toggle("on", b.dataset.t === t); b.setAttribute("aria-selected", b.dataset.t === t); });
    const q = t === "notice" ? {section: "notice"} : t === "media" ? {section: "release"} : {section: "weverse", kind: t};
    feedInto($("#feed"), q, t === "fan" ? "<b>No fan posts yet</b>Be the first to write to an artist." : "<b>Nothing here yet</b>Posts from the VIVID Discord will show up here."); };
  $$(".tab").forEach(b => b.onclick = () => go(b.dataset.t)); go(S.feedTab);
  sideCol($("#side"));
}
function pgArtists() {
  const list = artistsOnly(), staff = staffOnly(), groups = (S.D.spaces || []).filter(s => s.section === "weverse");
  const card = a => `<a class="acard" href="#/a/${esc(a.slug)}"><div class="ph">${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : esc(initials(a.name))}</div><div class="t"><b>${esc(a.name)}</b><small>${esc(a.position || a.label || "")}</small></div></a>`;
  app.innerHTML = `<h1 class="h big">Artists</h1>
    ${groups.length ? `<h2 class="h" style="margin-top:22px">Communities</h2><div class="agrid" style="margin-top:12px">${groups.map(s => `<a class="acard" href="#/s/${esc(s.id)}"><div class="ph">${s.image ? `<img src="${esc(s.image)}" alt="">` : esc(initials(spaceName(s)))}</div><div class="t"><b>${esc(spaceName(s))}</b><small>${s.kind === "solo" ? "Soloist" : "Group"}</small></div></a>`).join("")}</div>` : ""}
    <h2 class="h" style="margin-top:26px">Artists</h2>
    ${list.length ? `<div class="agrid" style="margin-top:12px">${list.map(card).join("")}</div>` : `<div class="panel empty" style="margin-top:12px"><b>No artists yet</b>VIVID's first group hasn't debuted. Artists appear here once they're signed.</div>`}
    ${staff.length ? `<h2 class="h" style="margin-top:30px">The label</h2><p class="sub" style="margin:4px 0 0">The people running VIVID Entertainment.</p><div class="agrid" style="margin-top:12px">${staff.map(card).join("")}</div>` : ""}`;
}
function pgArtist(slug) {
  const a = artist(slug);
  if (!a) { app.innerHTML = `<div class="panel empty"><b>Artist not found</b><a href="#/artists">See all artists</a></div>`; return; }
  const sp = (S.D.spaces || []).filter(s => s.section === "weverse" && (a.spaces || []).includes(s.id));
  app.innerHTML = `<section class="ahero"><div class="ahero-in">${a.image ? `<img class="pic" src="${esc(a.image)}" alt="${esc(a.name)}">` : `<div class="pic">${esc(initials(a.name))}</div>`}
      <div style="flex:1 1 280px;min-width:0"><div class="eyebrow">${esc(a.label || "VIVID Entertainment")}${a.group ? " · " + esc(a.group) : ""}</div><h1>${esc(a.name)}</h1>
      ${a.position ? `<div style="margin-top:8px;color:#F6E3EA;font-weight:600">${esc(a.position)}</div>` : ""}
      <div class="acts">${sp.map(s => `<a class="btn silver" href="#/s/${esc(s.id)}">${esc(spaceName(s))} community</a>`).join("")}${S.me && S.me.artists.includes(a.slug) ? `<a class="btn line" href="#/write?as=${esc(a.slug)}">Post as ${esc(a.name)}</a>` : ""}</div></div></div></section>
    <div class="cols"><aside class="col-l"><div class="panel"><h2 class="h">Profile</h2><dl class="facts">
      ${[["Real name", a.real_name], ["Birthday", a.birthday], ["Faceclaim", a.faceclaim], ["Position", a.position], ["Fandom", a.fandom]].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
      ${a.notes ? `<p class="sub" style="margin:14px 0 0;font-size:14px">${md(a.notes)}</p>` : ""}</div></aside>
      <section class="col-m"><h2 class="h">Posts</h2><div id="feed" style="display:flex;flex-direction:column;gap:14px"></div></section></div>`;
  feedInto($("#feed"), {artist: a.slug}, `<b>No posts yet</b>${esc(a.name)} hasn't posted on HUE.`);
}
function pgSpace(id) {
  const s = space(id);
  if (!s) { app.innerHTML = `<div class="panel empty"><b>Community not found</b><a href="#/artists">See all communities</a></div>`; return; }
  app.innerHTML = `<section class="ahero"><div class="ahero-in">${s.image ? `<img class="pic" src="${esc(s.image)}" alt="">` : `<div class="pic">${esc(initials(spaceName(s)))}</div>`}
      <div style="flex:1 1 280px;min-width:0"><div class="eyebrow">VIVID Entertainment · ${s.kind === "solo" ? "Soloist" : "Group"}</div><h1>${esc(spaceName(s))}</h1>
      <div class="acts"><a class="btn silver" href="#/write?space=${esc(s.id)}">Write a post</a>${s.url ? `<a class="btn line" href="${esc(s.url)}" target="_blank" rel="noopener">Open in Discord</a>` : ""}</div></div></div></section>
    <div class="col-m" style="max-width:760px;margin:0 auto"><div class="tabs"><button class="tab" data-t="artist">Artist</button><button class="tab" data-t="fan">Fans</button></div><div id="feed" style="display:flex;flex-direction:column;gap:14px"></div></div>`;
  const go = t => { $$(".tab").forEach(b => b.classList.toggle("on", b.dataset.t === t)); feedInto($("#feed"), {space: s.id, kind: t}, t === "fan" ? "<b>No fan posts yet</b>Write the first one." : "<b>No artist posts yet</b>Posts from this Weverse thread on Discord will appear here."); };
  $$(".tab").forEach(b => b.onclick = () => go(b.dataset.t)); go("artist");
}
function pgSection(sec, title, empty) {
  app.innerHTML = `<div class="col-m" style="max-width:760px;margin:0 auto"><h1 class="h big">${title}</h1>${sec === "live" ? `<p class="sub" style="margin:0">Text lives from the VIVID Discord, newest first.</p>` : ""}<div id="feed" style="display:flex;flex-direction:column;gap:14px"></div></div>`;
  feedInto($("#feed"), {section: sec}, empty);
}
async function pgPost(id) {
  app.innerHTML = `<div class="col-m" style="max-width:760px;margin:0 auto"><div class="skel"></div></div>`;
  let r; try { r = await api("/post?id=" + encodeURIComponent(id)); } catch (e) { app.innerHTML = `<div class="panel empty"><b>Post not found</b>${esc(e.message)}</div>`; return; }
  const p = r.post;
  const opts = asOptions();
  app.innerHTML = `<div class="col-m" style="max-width:760px;margin:0 auto"><a href="javascript:history.back()" class="sub" style="font-weight:700">‹ Back</a>${postCard(p, true)}
    <section class="panel"><h2 class="h">Comments</h2><div class="cmts" id="cmts">${r.comments.map(cmtHtml).join("") || `<p class="sub" id="nocmt">No comments yet.</p>`}</div>
    ${S.me ? `<form id="cf" style="margin-top:12px"><div class="row">${opts.length > 1 ? `<label class="sr" for="cas">Comment as</label><select class="inp" id="cas" style="width:auto">${opts.join("")}</select>` : ""}</div>
      <label class="sr" for="ct">Your comment</label><textarea class="inp" id="ct" maxlength="1000" placeholder="Write a comment" style="min-height:80px;margin-top:8px"></textarea>
      <div class="row" style="margin-top:8px;justify-content:space-between"><span class="note">Your comment is also posted in the Discord thread.</span><button class="btn">Comment</button></div></form>`
      : `<p class="note" style="margin-top:12px"><a href="#/signin">Sign in with Discord</a> to comment.</p>`}</section></div>`;
  const f = $("#cf");
  if (f) f.onsubmit = async e => { e.preventDefault(); const t = $("#ct").value.trim(); if (!t) return;
    const b = f.querySelector("button"); b.disabled = true;
    try { const c = await api("/comment", {method: "POST", body: JSON.stringify({id: p.id, text: t, as: $("#cas")?.value || ""})}); $("#nocmt")?.remove(); $("#cmts").insertAdjacentHTML("beforeend", cmtHtml(c.comment)); $("#ct").value = ""; }
    catch (err) { toast(err.message); } b.disabled = false; };
  $("#cmts").onclick = async e => { const x = e.target.closest("[data-rmc]"); if (!x || !confirm("Remove this comment?")) return;
    try { await api("/remove", {method: "POST", body: JSON.stringify({type: "comment", id: x.dataset.rmc})}); x.closest(".cmt").remove(); } catch (err) { toast(err.message); } };
}
function cmtHtml(c) {
  const a = c.artist && artist(c.artist), name = a ? a.name : c.author;
  return `<div class="cmt${a ? " artist" : ""}">${av(name, c.avatar || (a && a.image))}<div style="min-width:0;flex:1"><b>${esc(name)}</b> <span class="meta">${a ? "Artist · " : ""}${ago(c.ts)}</span>
    <p>${md(c.text)}</p>${c.mine || (S.me && S.me.staff) ? `<button class="lnk" data-rmc="${esc(c.id)}" type="button">Remove</button>` : ""}</div></div>`;
}
function asOptions(sel = "") {
  if (!S.me) return [];
  return [`<option value="">${esc(S.me.user.name)} (you, as a fan)</option>`, ...S.me.artists.map(s => { const a = artist(s); return `<option value="${esc(s)}"${s === sel ? " selected" : ""}>${esc(a ? a.name : s)}</option>`; })];
}
function pgWrite(q) {
  if (!S.me) { app.innerHTML = `<div class="panel empty" style="max-width:560px;margin:0 auto"><b>Sign in to post</b>HUE uses your Discord account.<div style="margin-top:14px"><a class="btn" href="#/signin">Sign in with Discord</a></div></div>`; return; }
  const sp = (S.D.spaces || []).filter(s => s.section === "weverse" || S.me.staff || (s.section === "live" && S.me.artists.length));
  const label = s => ({weverse: "", live: "Live · ", release: "Release · ", notice: "Notice · "}[s.section] || "") + spaceName(s);
  app.innerHTML = `<form class="panel" id="wf" style="max-width:640px;margin:0 auto"><h1 class="h big">Write a post</h1>
    <div class="field"><label for="wsp">Where</label><select class="inp" id="wsp">${sp.map(s => `<option value="${esc(s.id)}"${s.id === q.get("space") ? " selected" : ""}>${esc(label(s))}</option>`).join("")}</select></div>
    <div class="field"><label for="was">Post as</label><select class="inp" id="was">${asOptions(q.get("as") || "").join("")}</select></div>
    <div class="field" id="wtf" hidden><label for="wt">Title</label><input class="inp" id="wt" maxlength="200"></div>
    <div class="field"><label for="wx">Post</label><textarea class="inp" id="wx" maxlength="2000" placeholder="What's happening?"></textarea></div>
    <div class="field"><label for="wf1">Pictures (up to 4)</label><input type="file" id="wf1" accept="image/png,image/jpeg,image/webp,image/gif" multiple><div class="thumbs" id="wth"></div></div>
    <p class="err" id="we" role="alert"></p>
    <div class="row" style="justify-content:space-between"><span class="note">It appears here straight away and in the Discord within a minute.</span><button class="btn" id="wgo">Post</button></div></form>`;
  if (!sp.length) { $("#wf").innerHTML = `<div class="empty"><b>Nowhere to post yet</b>Communities appear once Kairo syncs the Discord.</div>`; return; }
  const media = [];
  const upd = () => { const s = space($("#wsp").value); $("#wtf").hidden = !(s && (s.section === "notice" || s.section === "release")); };
  $("#wsp").onchange = upd; upd();
  const thumbs = () => { $("#wth").innerHTML = media.map((u, i) => `<div><img src="${esc(u)}" alt="Picture ${i + 1}"><button type="button" data-i="${i}" aria-label="Remove picture ${i + 1}">×</button></div>`).join(""); };
  $("#wth").onclick = e => { const b = e.target.closest("[data-i]"); if (b) { media.splice(+b.dataset.i, 1); thumbs(); } };
  $("#wf1").onchange = async e => {
    for (const f of [...e.target.files].slice(0, 4 - media.length)) {
      $("#we").textContent = "Uploading " + f.name + "…";
      try { const r = await api("/upload", {method: "POST", body: f, headers: {"Content-Type": f.type}}); media.push(r.url); thumbs(); $("#we").textContent = ""; }
      catch (err) { $("#we").textContent = err.message; }
    }
    e.target.value = "";
  };
  $("#wf").onsubmit = async e => { e.preventDefault(); const b = $("#wgo"); b.disabled = true; $("#we").textContent = "";
    try { const r = await api("/post", {method: "POST", body: JSON.stringify({space: $("#wsp").value, as: $("#was").value, title: $("#wt").value, text: $("#wx").value, media})});
      toast("Posted."); location.hash = "#/p/" + r.id; }
    catch (err) { $("#we").textContent = err.message; b.disabled = false; } };
}
function pgMe() {
  if (!S.me) return pgSignin(new URLSearchParams());
  const u = S.me.user;
  app.innerHTML = `<div class="panel" style="max-width:640px;margin:0 auto"><div class="row">${av(u.name, u.avatar)}<div><b style="font-size:18px">${esc(u.name)}</b><div class="sub">Signed in with Discord${S.me.staff ? " · Staff" : ""}</div></div></div>
    <h2 class="h" style="margin-top:22px">Your artists</h2>
    ${S.me.artists.length ? `<div class="alist">${S.me.artists.map(s => { const a = artist(s) || {name: s}; return `<a href="#/a/${esc(s)}">${av(a.name, a.image)}<span><b>${esc(a.name)}</b><small>${esc(a.position || "")}</small></span></a>`; }).join("")}</div>`
      : `<p class="sub">You don't own a VIVID OC yet. Staff link OCs to their owners in the server; once one is yours, you can post as them here.</p>`}
    <div class="row" style="margin-top:22px"><a class="btn" href="#/write">Write a post</a><button class="btn ghost" id="so" type="button">Sign out</button></div></div>`;
  $("#so").onclick = () => { localStorage.removeItem("hue-token"); S.tok = ""; S.me = null; whoBox(); location.hash = "#/"; };
}
function pgSignin(q) {
  if (q.get("token")) { S.tok = q.get("token"); localStorage.setItem("hue-token", S.tok); history.replaceState(null, "", location.pathname + "#/"); return boot(); }
  app.innerHTML = `<div class="panel" style="max-width:520px;margin:30px auto;text-align:center;padding:34px 24px">
    <div class="lock" style="justify-content:center"><span class="sw" aria-hidden="true"><i></i><i></i><i></i></span><span class="lock-hue">hue</span><span class="lock-by">by VIVID</span></div>
    <p style="margin:16px 0 0">Sign in with the Discord account you use in the VIVID server. Then you can like, comment and post as your OCs.</p>
    ${q.get("failed") ? `<p class="err">Discord didn't finish signing you in. Try again.</p>` : ""}
    <a class="btn" style="margin-top:20px" href="${esc(S.D.api.replace(/\/$/, ""))}/login">Sign in with Discord</a>
    <p class="note" style="margin-top:14px">HUE only sees your Discord name and picture.</p></div>`;
}
function whoBox() {
  $("#who").innerHTML = S.me ? `<a class="btn sm" href="#/write">Post</a><a href="#/me" aria-label="Your profile">${av(S.me.user.name, S.me.user.avatar)}</a>` : `<a class="btn" href="#/signin">Sign in<span class="long">&nbsp;with Discord</span></a>`;
}
// ---------------------------------------------------------------- router
async function route() {
  const [path, qs] = location.hash.replace(/^#/, "").split("?"), q = new URLSearchParams(qs || ""), seg = (path || "/").split("/").filter(Boolean);
  const nav = {"": "home", feed: "feed", artists: "artists", a: "artists", s: "artists", releases: "releases", notices: "notices", live: "live", write: "write", me: "me", signin: "me"}[seg[0] || ""] || "";
  $$("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === nav));
  window.scrollTo(0, 0);
  try {
    if (!seg.length) await pgHome();
    else if (seg[0] === "feed") await pgFeed();
    else if (seg[0] === "artists") pgArtists();
    else if (seg[0] === "a") pgArtist(decodeURIComponent(seg[1] || ""));
    else if (seg[0] === "s") pgSpace(decodeURIComponent(seg[1] || ""));
    else if (seg[0] === "p") await pgPost(decodeURIComponent(seg[1] || ""));
    else if (seg[0] === "releases") pgSection("release", "Releases", "<b>No releases yet</b>Teasers, debuts and comebacks from the Discord appear here.");
    else if (seg[0] === "notices") pgSection("notice", "Notices", "<b>No notices yet</b>Announcements from VIVID appear here.");
    else if (seg[0] === "live") pgSection("live", "Live", "<b>No lives yet</b>Text lives from the Discord appear here.");
    else if (seg[0] === "write") pgWrite(q);
    else if (seg[0] === "me") pgMe();
    else if (seg[0] === "signin") pgSignin(q);
    else app.innerHTML = `<div class="panel empty"><b>Page not found</b><a href="#/">Back to the feed</a></div>`;
  } catch (e) { app.innerHTML = `<div class="panel empty"><b>Something went wrong</b>${esc(e.message)}</div>`; }
  document.title = (app.querySelector("h1")?.textContent?.trim() ? app.querySelector("h1").textContent.trim() + " · " : "") + "HUE by VIVID";
}
async function boot() {
  if (!S.D) S.D = await fetch("data.json?" + Date.now()).then(r => r.json()).catch(() => ({api: "", artists: [], spaces: []}));
  if (S.tok && S.D.api) { try { const m = await api("/me"); S.me = m.user ? m : null; } catch { S.me = null; } if (!S.me) { localStorage.removeItem("hue-token"); S.tok = ""; } }
  if (!S.D.api) { whoBox(); $("#who").innerHTML = ""; app.innerHTML = `<section class="hero"><div class="hero-in"><div class="hero-txt"><div class="eyebrow">VIVID Entertainment</div><h1>HUE is almost here.</h1><p>The home of VIVID's artists is being set up. Posts, lives, releases and notices from the server will appear here soon.</p></div><img class="hero-img" src="vivid-ent.jpg" alt="VIVID Entertainment"></div></section>`; return; }
  whoBox(); route();
}
addEventListener("hashchange", route);
boot();
