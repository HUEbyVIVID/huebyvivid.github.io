/* HUE by VIVID · front end */
"use strict";
const S = {D: null, me: null, site: null, tok: localStorage.getItem("hue-token") || "", feedTab: ""};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const app = $("#app");

function upload(file, onPct) {          // like api("/upload") but reports progress (videos can be big)
  const type = file.type === "video/x-m4v" ? "video/mp4" : file.type;
  return new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open("POST", S.D.api.replace(/\/$/, "") + "/upload");
    if (S.tok) x.setRequestHeader("Authorization", "Bearer " + S.tok); x.setRequestHeader("Content-Type", type);
    x.upload.onprogress = e => e.lengthComputable && onPct && onPct(Math.round(e.loaded / e.total * 100));
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} x.status < 300 ? res(j) : rej(new Error(j.error || "The upload didn't work. Try again.")); };
    x.onerror = () => rej(new Error("The upload was interrupted. Check your connection and try again.")); x.send(file); });
}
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
const activeAs = () => { const v = localStorage.getItem("hue-acct") || ""; return S.me && (S.me.artists.includes(v) || (S.me.fans || []).some(f => f.id === v)) ? v : ""; };
const asLabel = v => !v ? (S.me ? S.me.user.name : "You") : v.startsWith("f:") ? ((S.me.fans || []).find(f => f.id === v) || {}).name : (artist(v) || {name: v}).name;
const PLAT = {instagram: "Instagram", twitter: "Twitter", tiktok: "TikTok", youtube: "YouTube"};
const fmtN = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : n >= 1e4 ? Math.round(n / 1e3) + "K" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K" : String(n);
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

// social posts look like the app they were posted on
const SI = {
  heart: ICON.heart, chat: ICON.chat, share: ICON.share,
  send: '<svg viewBox="0 0 24 24"><path d="M21 3L3 10.5l7 2.5 2.5 7z"/><path d="M21 3l-11 10"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
  rt: '<svg viewBox="0 0 24 24"><path d="M7 7h11v6M17 17H6v-6"/><path d="M15 4l3 3-3 3M9 20l-3-3 3-3"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>'};
const VBADGE = `<svg class="vb" viewBox="0 0 24 24" role="img" aria-label="Verified"><path d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z" fill="#3897f0"/><path d="M8 12.3l2.7 2.7L16.2 9.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const isVid = u => /\.(mp4|webm|mov)(\?|#|$)/i.test(u || "");
const spId = u => { const m = String(u || "").match(/open\.spotify\.com\/(?:intl-[\w-]+\/)?(track|album|playlist|episode)\/(\w+)/); return m ? m[1] + "/" + m[2] : ""; };
const ytThumb = (lk, cls = "") => `<button type="button" class="yt-lite ${cls}" data-yt="${esc(lk.vid)}" aria-label="Play video"><img src="https://i.ytimg.com/vi/${esc(lk.vid)}/hqdefault.jpg" alt="" loading="lazy"><span class="yt-play">${SI.play}</span></button>`;
const linkCard = lk => { let host = ""; try { host = new URL(lk.url).hostname.replace(/^www\./, ""); } catch {} return `<a class="lk-card" href="${esc(lk.url)}" target="_blank" rel="noopener"><b>${esc(host)}</b><span>${esc(lk.url)}</span></a>`; };
const mediaEl = (u, alt, cls = "") => isVid(u) ? `<video class="${cls} auto" src="${esc(u)}" muted loop playsinline preload="metadata" aria-label="${esc(alt)}"></video>` : `<img class="${cls}" src="${esc(u)}" alt="${esc(alt)}" loading="lazy">`;
const peek = (p, n, style) => (p.top || []).slice(0, n).map(c => { const a = c.artist && artist(c.artist), nm = a ? a.name : c.handle || c.author;
  return style === "ig" ? `<div class="ig-peek"><b>${esc(nm)}</b> ${esc(c.text)}</div>` : `<div class="peek">${av(a ? a.name : c.author, c.avatar || (a && a.image) || "")}<div><b>${esc(a ? a.name : c.author)}</b>${a ? ` <span class="peek-r">Artist</span>` : ""} <span>${esc(c.text)}</span></div></div>`; }).join("");
const nfmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : n >= 1e4 ? Math.round(n / 1e3) + "K" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K" : String(n || 0);
function snsCard(p, plat, full) {
  const a = p.artist && artist(p.artist), name = a ? a.name : p.author, img = p.avatar || (a && a.image) || "";
  const h = p.handle || (name || "").toLowerCase().replace(/[^a-z0-9._]+/g, ""), prof = p.acct ? `#/u/${encodeURIComponent(p.acct)}` : a ? `#/a/${a.slug}` : "";
  const L = (x, c = "") => prof ? `<a href="${esc(prof)}" class="${c}">${x}</a>` : `<span class="${c}">${x}</span>`;
  const m = p.media || [], song = (p.extra || {}).song, text = (p.text || "").trim(), t = ago(p.ts);
  const can = p.mine || (S.me && S.me.staff);
  const rm = can ? `<details class="sx-menu"><summary aria-label="Post options">⋯</summary><div>${full ? "" : `<a href="#/p/${esc(p.id)}">${S.me && S.me.staff ? "Likes, comments and repost" : "Open post"}</a>`}<button type="button" class="rm">Delete post</button></div></details>` : "";
  const syn = p.src === "discord" ? `<span class="sx-dc" title="Posted in the VIVID Discord">Discord</span>` : "";
  const like = `<button type="button" class="like${p.liked ? " liked" : ""}" aria-pressed="${p.liked}" aria-label="Like">${SI.heart}<span>${nfmt(p.likes)}</span></button>`;
  const cm = `<a href="#/p/${esc(p.id)}" data-cm="${esc(p.id)}" class="sx-c" aria-label="Comments">${SI.chat}<span>${nfmt(p.comments)}</span></a>`;
  const sh = `<button type="button" class="share" aria-label="Copy link">${SI.share}</button>`;
  const pics = cls => m.length ? `<div class="${cls} n${Math.min(4, m.length)}">${m.slice(0, 4).map(u => isVid(u) ? `<div><video src="${esc(u)}" controls playsinline preload="metadata"></video></div>` : `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Picture from @${esc(h)}" loading="lazy"></a>`).join("")}</div>` : "";
  const songLine = song ? (spId(song.url) ? `<button type="button" class="sx-song" data-sp="${esc(spId(song.url))}" aria-label="Play ${esc(song.name)}">${SI.note}<span>${esc(song.name)}</span><em class="sx-pl">▶</em></button>` : song.url ? `<a class="sx-song" href="${esc(song.url)}" target="_blank" rel="noopener">${SI.note}<span>${esc(song.name)}</span></a>` : `<span class="sx-song">${SI.note}<span>${esc(song.name)}</span></span>`) : "";
  const wrap = inner => `<article class="post sns sx sx-${plat}" data-id="${esc(p.id)}">${inner}</article>`;
  if (plat === "instagram") return wrap(`
    <header class="sx-hd">${L(av(name, img), "sx-av")}<div class="sx-who">${L(`<b>${esc(h)}</b>${p.verified ? VBADGE : ""}`)}${songLine}</div>${syn}${rm}</header>
    ${m.length ? `<div class="ig-wrap"><div class="ig-pics" data-n="${m.length}">${m.map(u => mediaEl(u, "From @" + h)).join("")}</div>${m.length > 1 ? `<button type="button" class="ig-nav prev" aria-label="Previous picture" hidden>‹</button><button type="button" class="ig-nav next" aria-label="Next picture">›</button><div class="ig-dots">${m.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>` : ""}</div>` : `<div class="ig-txt">${md(text)}</div>`}
    <div class="sx-act">${like}${cm}<button type="button" class="share" aria-label="Copy link">${SI.send}</button><button type="button" class="sx-save" aria-label="Save">${SI.save}</button></div>
    <div class="ig-likes">${p.likes ? `${nfmt(p.likes)} ${p.likes === 1 ? "like" : "likes"}` : "Be the first to like this"}</div>
    ${m.length && text ? `<div class="ig-cap">${L(`<b>${esc(h)}</b>`)} ${md(text)}</div>` : ""}
    ${p.comments ? `<a class="ig-more" data-cm="${esc(p.id)}" href="#/p/${esc(p.id)}">View ${p.comments === 1 ? "1 comment" : `all ${nfmt(p.comments)} comments`}</a>` : ""}${full ? "" : peek(p, 2, "ig")}
    <time class="ig-t">${t}</time>`);
  if (plat === "twitter") return wrap(`
    <div class="tw">${L(av(name, img), "sx-av")}<div class="tw-main">
      <div class="tw-hd">${L(`<b>${esc(name)}</b>${p.verified ? VBADGE : ""}`)}<span class="tw-h">@${esc(h)} · ${t}</span>${syn}${rm}</div>
      ${text ? `<div class="tw-txt">${md(text)}</div>` : ""}${pics("tw-pics")}${(p.extra || {}).link ? ((p.extra.link.kind === "youtube") ? `<div class="tw-yt">${ytThumb(p.extra.link)}</div>` : linkCard(p.extra.link)) : ""}
      ${!full && (p.top || [])[0] ? `<a class="tw-reply" data-cm="${esc(p.id)}" href="#/p/${esc(p.id)}">${peek(p, 1)}</a>` : ""}<div class="sx-act tw-act">${cm}<span class="tw-rt" title="Reposts">${SI.rt}${p.shares ? `<span>${nfmt(p.shares)}</span>` : ""}</span>${like}${p.views ? `<span class="tw-v" title="Views"><svg viewBox="0 0 24 24"><path d="M5 20V10M10 20V4M15 20v-7M20 20v-11"/></svg><span>${nfmt(p.views)}</span></span>` : ""}${sh}</div></div></div>`);
  if (plat === "tiktok") { const v = m.find(isVid), pics = m.filter(u => !isVid(u)), lk = (p.extra || {}).link, sp = song && spId(song.url);
    const stage = v ? `<video class="tt-bg tt-vid auto" src="${esc(v)}" muted loop playsinline preload="metadata"></video><button type="button" class="tt-snd" aria-label="Turn sound on">${SI.mute}</button><div class="tt-prog"><i></i></div>`
      : lk && lk.kind === "tiktok" && lk.vid ? `<iframe class="tt-bg tt-if" src="https://www.tiktok.com/player/v1/${esc(lk.vid)}?autoplay=0&loop=1&music_info=0&description=0&rel=0&controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=0&timestamp=0&native_context_menu=0&closed_caption=0" loading="lazy" allow="autoplay; encrypted-media; fullscreen" title="TikTok video from @${esc(h)}"></iframe>`
      : lk && lk.kind === "youtube" ? ytThumb(lk, "tt-bg") : pics.length ? `<div class="ig-wrap tt-bg"><div class="ig-pics tt-pics">${pics.map(u => `<img src="${esc(u)}" alt="Photo from @${esc(h)}" loading="lazy">`).join("")}</div>${pics.length > 1 ? `<div class="ig-dots">${pics.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>` : ""}</div>`
      : `<div class="tt-bg tt-plain"><p>${md(text || "")}</p></div>`;
    const cap = text && (v || pics.length || lk) ? `<div class="tt-txt">${md(text).replace(/(^|\s)(#[\p{L}\p{N}_]+)/gu, "$1<b>$2</b>")}</div>` : "";
    return wrap(`<div class="tt">${stage}<div class="tt-top" aria-hidden="true"><span>Following</span><b>For You</b></div>
      <div class="tt-side"><span class="tt-me">${L(av(name, img), "sx-av")}<i aria-hidden="true">+</i></span>${like}${cm}<button type="button" class="sx-save tt-sv" aria-label="Save">${SI.save}<span>${nfmt(Math.round((p.likes || 0) * .06))}</span></button><button type="button" class="share" aria-label="Copy link">${SI.share}<span>${nfmt(p.shares || 0)}</span></button>
        <button type="button" class="tt-disc"${sp ? ` data-sp="${esc(sp)}" aria-label="Play ${esc(song.name)}"` : ' aria-label="Sound" disabled'}>${av(name, img)}</button></div>
      <div class="tt-cap">${L(`<b>${esc(name)}</b>${p.verified ? VBADGE : ""}`)} <span class="tt-h">· ${t}</span>${syn}${rm}${cap}${lk && lk.kind !== "tiktok" && !(lk.kind === "youtube") ? linkCard(lk) : ""}
        <div class="tt-snd-l">${SI.note}<span class="mq"><span>${esc(song ? song.name : `original sound - ${h}`)}</span></span></div></div>${p.views ? `<span class="tt-views">▶ ${nfmt(p.views)}</span>` : ""}</div>`); }
  if (plat === "youtube") { const v = m.find(isVid), th = m.find(u => !isVid(u)), lk = (p.extra || {}).link, title = p.title || text.split("\n")[0] || "Untitled";
    const sub = `${L(esc(name) + (p.verified ? VBADGE : ""))}<span>${p.views ? nfmt(p.views) + " views" : nfmt(p.likes) + " likes"} · ${t}</span>`;
    if (!full) return wrap(`<a class="yt-thumb" href="#/p/${esc(p.id)}" aria-label="Watch ${esc(title)}">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : v ? `<video src="${esc(v)}#t=0.5" muted preload="metadata" class="yt-pv"></video>` : lk && lk.kind === "youtube" ? `<img src="https://i.ytimg.com/vi/${esc(lk.vid)}/hqdefault.jpg" alt="" loading="lazy">` : `<div class="yt-plain"></div>`}
        ${v ? `<span class="yt-dur" data-v="${esc(v)}"></span>` : ""}</a>
      <div class="yt-meta">${L(av(name, img), "sx-av")}<div class="yt-mm"><a class="yt-title" href="#/p/${esc(p.id)}">${esc(title)}</a><div class="yt-sub">${sub}</div></div>${syn}${rm}</div>`);
    return wrap(`<div class="yt-player">${v ? `<video src="${esc(v)}" controls autoplay playsinline${th ? ` poster="${esc(th)}"` : ""}></video>` : lk && lk.kind === "youtube" ? `<iframe src="https://www.youtube-nocookie.com/embed/${esc(lk.vid)}?rel=0&playsinline=1" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen title="${esc(title)}"></iframe>` : th ? `<img src="${esc(th)}" alt="">` : `<div class="yt-plain"></div>`}</div>
      <h1 class="yt-h1">${esc(title)}</h1>
      <div class="yt-row">${L(av(name, img), "sx-av")}<div class="yt-ch">${L(`<b>${esc(name)}</b>${p.verified ? VBADGE : ""}`)}<small class="yt-subs" data-acct="${esc(p.acct || "")}"></small></div>${prof ? `<a class="yt-subbtn" href="${esc(prof)}">Subscribe</a>` : ""}
        <div class="yt-pills"><span class="yt-pill">${like}<i></i><span class="yt-dn" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 14V3M7 14l4 7c1.5 0 2.5-1 2.3-2.5L12.8 15H19a2 2 0 002-2.3l-1.2-7A2 2 0 0017.8 4H7"/></svg></span></span>
          <button type="button" class="yt-pill share">${SI.share}<span>Share</span></button><button type="button" class="yt-pill sx-save">${SI.save}<span>Save</span></button>${rm}</div></div>
      <div class="yt-desc"><b>${p.views ? nfmt(p.views) + " views" : nfmt(p.likes) + " likes"}  ${t}</b>${song ? `<div>${songLine}</div>` : ""}${text && p.title ? `<div>${md(text)}</div>` : ""}${lk && lk.kind !== "youtube" ? linkCard(lk) : ""}</div>`); }
  return "";
}
function postCard(p, full = false) {
  const a = p.artist && artist(p.artist), sp = space(p.space);
  if (p.section === "sns" && sp && PLAT[sp.platform]) { const c = snsCard(p, sp.platform, full); if (c) return c; }
  const role = a ? (a.position || "") : ({fan: "Fan", owner: "Owner", staff: "Staff", official: "Official"}[p.kind] || "");
  const where = p.section === "weverse" && sp ? spaceName(sp) : p.section === "notice" ? "VIVID Notice" : p.section === "release" ? "Release" : p.section === "live" ? "Live" : p.section === "sns" && sp ? PLAT[sp.platform] || "Social" : "";
  const name = a ? a.name : p.author, img = p.avatar || (a && a.image) || "";
  const prof = p.section === "sns" && p.acct ? `#/u/${encodeURIComponent(p.acct)}` : a ? `#/a/${a.slug}` : "";
  const m = p.media || [];
  const text = p.text || "", tr = text.match(/\n*\|\|([\s\S]+)\|\|\s*$/), body = tr && /translat/i.test(text.slice(Math.max(0, tr.index - 40), tr.index + 2)) ? text.slice(0, tr.index) : text;
  return `<article class="post${p.section === "notice" ? " notice" : ""}${p.section === "sns" && sp ? " sns sns-" + esc(sp.platform) : ""}" data-id="${esc(p.id)}"><div class="post-in">
    <div class="post-hd">${prof ? `<a href="${esc(prof)}" tabindex="-1">${av(name, img)}</a>` : av(name, img)}
      <div class="who2"><div>${prof ? `<a href="${esc(prof)}" style="color:inherit;text-decoration:none"><b>${esc(name)}</b></a>` : `<b>${esc(name)}</b>`} ${role ? `<span class="role">· ${esc(role)}</span>` : ""}</div>
        <div class="meta">${where ? (sp && p.section === "weverse" ? `<a href="#/s/${esc(sp.id)}" style="color:inherit">${esc(where)}</a>` : esc(where)) + " · " : ""}${ago(p.ts)}${p.edited ? " · edited" : ""}</div></div>
      ${p.src === "discord" ? `<span class="chip" title="Posted in the VIVID Discord">from Discord</span>` : p.synced ? `<span class="chip" title="Also posted in the VIVID Discord">on Discord</span>` : ""}</div>
    ${p.title ? `<h2 class="post-title">${esc(p.title)}</h2>` : ""}
    ${body.trim() ? `<div class="post-body">${md(body.trim())}</div>` : ""}
    ${tr && body !== text ? `<button class="trans" type="button" aria-expanded="false">See translation</button><div class="trans-t" hidden>${md(tr[1])}</div>` : ""}
    ${m.length ? `<div class="media n${Math.min(4, m.length)}">${m.slice(0, 4).map((u, i) => isVid(u) ? `<div><video src="${esc(u)}" controls playsinline preload="metadata"></video></div>` : `<a href="${esc(u)}" target="_blank" rel="noopener"${i === 3 && m.length > 4 ? ` class="more-pics" data-more="+${m.length - 4}"` : ""}><img src="${esc(u)}" alt="Picture from ${esc(name)}" loading="lazy"></a>`).join("")}</div>` : ""}
    ${!full && (p.top || []).length && p.section !== "dm" ? `<a class="peeks" data-cm="${esc(p.id)}" href="#/p/${esc(p.id)}">${peek(p, 2)}${p.comments > 2 ? `<span class="peek-more">View all ${nfmt(p.comments)} comments</span>` : ""}</a>` : ""}
    <div class="post-ft"><button type="button" class="like${p.liked ? " liked" : ""}" aria-pressed="${p.liked}" aria-label="Like">${ICON.heart}<span>${p.likes || 0}</span></button>
      <a href="#/p/${esc(p.id)}" data-cm="${esc(p.id)}" aria-label="Comments">${ICON.chat}<span>${p.comments || 0}</span></a>
      <button type="button" class="share" aria-label="Copy link">${ICON.share}</button>
      ${(full && (p.mine || (S.me && S.me.staff))) || (S.me && S.me.staff && p.section === "notice") ? `<button type="button" class="rm" style="margin-left:auto">${p.section === "notice" ? "Delete notice" : "Remove"}</button>` : ""}</div>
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
  } else if (e.target.closest(".sx-save")) {
    if (!S.me) return toast("Sign in with Discord to save posts.");
    const b = e.target.closest(".sx-save");
    try { const r = await api("/save", {method: "POST", body: JSON.stringify({id})}); b.classList.toggle("saved", r.saved); toast(r.saved ? "Saved. Find it under Me → Saved." : "Removed from Saved."); } catch (err) { toast(err.message); }
  } else if (e.target.closest(".share")) {
    const u = location.href.split("#")[0] + "#/p/" + id;
    try { await navigator.clipboard.writeText(u); toast("Link copied."); } catch { prompt("Copy this link:", u); }
  } else if (e.target.closest(".rm")) {
    if (!confirm("Delete this from HUE and from Discord? This can't be undone.")) return;
    try { await api("/remove", {method: "POST", body: JSON.stringify({id})}); toast("Deleted from HUE and Discord.");
      if (location.hash.startsWith("#/p/")) location.hash = "#/"; else post.remove(); } catch (err) { toast(err.message); }
  }
});

// songs, video autoplay, TikTok sound, YouTube lite players
document.addEventListener("click", e => {
  const sp = e.target.closest("[data-sp]");
  if (sp) { e.preventDefault(); const card = sp.closest(".sx") || sp.closest(".post"), old = card.querySelector(".sx-player");
    if (old) { old.remove(); sp.classList.remove("on"); return; }
    document.querySelectorAll(".sx-player").forEach(x => x.remove()); document.querySelectorAll("[data-sp].on").forEach(x => x.classList.remove("on"));
    const pl = document.createElement("div"); pl.className = "sx-player";
    pl.innerHTML = `<iframe src="https://open.spotify.com/embed/${esc(sp.dataset.sp)}?utm_source=hue&theme=0" height="80" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Song player"></iframe><button type="button" class="sx-pclose" aria-label="Close player">×</button>`;
    pl.querySelector(".sx-pclose").onclick = () => { pl.remove(); sp.classList.remove("on"); };
    const at = card.querySelector(".sx-hd") || card.querySelector(".tt") || card.querySelector(".yt-desc") || card;
    at.classList.contains("tt") ? at.appendChild(pl) : at.insertAdjacentElement(at === card ? "beforeend" : "afterend", pl);
    sp.classList.add("on"); card.querySelectorAll("video").forEach(v => { v.muted = true; }); return; }
  const yt = e.target.closest("[data-yt]");
  if (yt) { const f = document.createElement("iframe"); f.className = yt.className.replace("yt-lite", "yt-if");
    f.src = `https://www.youtube-nocookie.com/embed/${yt.dataset.yt}?autoplay=1&rel=0&playsinline=1`; f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"; f.allowFullscreen = true; f.title = "YouTube video"; yt.replaceWith(f); return; }
  const snd = e.target.closest(".tt-snd");
  if (snd) { S.sound = !S.sound; document.querySelectorAll("video.tt-vid").forEach(v => { v.muted = !S.sound || v.paused; });
    document.querySelectorAll(".tt-snd").forEach(b => { b.innerHTML = S.sound ? SI.sound : SI.mute; b.setAttribute("aria-label", S.sound ? "Turn sound off" : "Turn sound on"); }); return; }
  const tv = e.target.closest(".tt-vid");
  if (tv) { if (tv.paused) { tv.play(); tv.closest(".tt").classList.remove("paused"); } else { tv.pause(); tv.closest(".tt").classList.add("paused"); } }
}, true);
const vidIO = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(en => { const v = en.target;
  if (en.isIntersecting && en.intersectionRatio > .6 && !matchMedia("(prefers-reduced-motion: reduce)").matches) { if (v.classList.contains("tt-vid")) v.muted = !S.sound; v.play().catch(() => {}); }
  else v.pause(); }), {threshold: [0, .6, 1]}) : null;
new MutationObserver(() => {
  document.querySelectorAll("video.auto:not([data-o])").forEach(v => { v.dataset.o = 1; vidIO && vidIO.observe(v);
    if (v.classList.contains("tt-vid")) v.addEventListener("timeupdate", () => { const i = v.closest(".tt")?.querySelector(".tt-prog i"); if (i && v.duration) i.style.width = (v.currentTime / v.duration * 100) + "%"; }); });
  document.querySelectorAll(".yt-dur[data-v]:not([data-o])").forEach(d => { d.dataset.o = 1; const v = d.parentElement.querySelector("video") || Object.assign(document.createElement("video"), {preload: "metadata", src: d.dataset.v});
    const put = () => { const t = Math.round(v.duration || 0); if (t) d.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; }; v.readyState >= 1 ? put() : v.addEventListener("loadedmetadata", put); });
  document.querySelectorAll(".yt-subs[data-acct]:not([data-o])").forEach(el => { el.dataset.o = 1; if (!el.dataset.acct) return;
    api("/account?id=" + encodeURIComponent(el.dataset.acct)).then(r => { el.textContent = fmtN(r.account.followers) + " subscribers"; }).catch(() => {}); });
}).observe(document.body, {childList: true, subtree: true});
// comments sheet: opens over the feed like the apps do
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-cm]"); if (!t || location.hash.startsWith("#/p/")) return;
  e.preventDefault(); e.stopPropagation(); openComments(t.dataset.cm, t.closest(".post"));
}, true);
async function openComments(id, card) {
  $(".csheet")?.remove();
  const plat = (card && (card.className.match(/sx-(instagram|twitter|tiktok|youtube)/) || [])[1]) || "hue";
  const el = document.createElement("div"); el.className = "csheet cs-" + plat; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Comments");
  el.innerHTML = `<div class="cs-in"><div class="cs-hd"><b id="csn">Comments</b><button type="button" class="cs-x" aria-label="Close">×</button></div><div class="cs-list" id="csl"><div class="skel"></div></div>
    ${S.me ? `<form class="cs-f" id="csf">${av(S.me.user.name, S.me.user.avatar)}<select class="inp" id="csa" aria-label="Comment as">${asOptions().join("")}</select><input class="inp" id="cst" maxlength="1000" placeholder="Add a comment…" aria-label="Your comment"><button class="cs-send">Post</button></form>`
      : `<p class="note cs-f"><a href="#/signin">Sign in with Discord</a> to comment.</p>`}<a class="cs-open" href="#/p/${esc(id)}">Open the post</a></div>`;
  document.body.appendChild(el); document.body.classList.add("noscroll");
  const close = () => { el.remove(); document.body.classList.remove("noscroll"); document.removeEventListener("keydown", esc_); };
  const esc_ = e => { if (e.key === "Escape") close(); }; document.addEventListener("keydown", esc_);
  el.onclick = e => { if (e.target === el || e.target.closest(".cs-x") || e.target.closest(".cs-open")) close(); };
  const row = c => { const a = c.artist && artist(c.artist), nm = a ? a.name : c.author;
    return `<div class="cs-c">${av(nm, c.avatar || (a && a.image) || "")}<div class="cs-b"><div><b>${esc(c.handle || nm)}</b>${a ? ` <span class="peek-r">Artist</span>` : ""} <span class="cs-t">${ago(c.ts)}</span></div><p>${md(c.text)}</p></div>
      <span class="cs-l" aria-label="${c.likes || 0} likes">${ICON.heart}${c.likes ? `<small>${nfmt(c.likes)}</small>` : ""}</span></div>`; };
  try { const r = await api("/post?id=" + encodeURIComponent(id)); const L = r.comments || [];
    $("#csn").textContent = r.post.comments ? `${nfmt(r.post.comments)} comments` : "Comments";
    $("#csl").innerHTML = L.length ? L.slice().sort((a, b) => (b.likes || 0) - (a.likes || 0) || b.ts - a.ts).map(row).join("") + (r.post.comments > L.length ? `<p class="note cs-rest">Showing ${L.length} of ${nfmt(r.post.comments)}.</p>` : "") : `<div class="empty"><b>No comments yet</b>Start the conversation.</div>`;
  } catch (err) { $("#csl").innerHTML = `<p class="err">${esc(err.message)}</p>`; }
  $("#cst")?.focus();
  $("#csf") && ($("#csf").onsubmit = async e => { e.preventDefault(); const v = $("#cst").value.trim(); if (!v) return;
    try { const c = await api("/comment", {method: "POST", body: JSON.stringify({id, text: v, as: $("#csa").value})}); $("#csl .empty")?.remove(); $("#csl").insertAdjacentHTML("afterbegin", row(c.comment)); $("#cst").value = "";
      const n = card && card.querySelector("[data-cm] span"); if (n && /^\d+$/.test(n.textContent)) n.textContent = +n.textContent + 1; } catch (err) { toast(err.message); } });
}
const igSync = g => { const i = Math.round(g.scrollLeft / g.clientWidth), n = g.children.length, box = g.parentElement;
  box.querySelectorAll(".ig-dots i").forEach((d, k) => d.classList.toggle("on", k === i));
  const pv = box.querySelector(".ig-nav.prev"), nx = box.querySelector(".ig-nav.next"); if (pv) pv.hidden = i <= 0; if (nx) nx.hidden = i >= n - 1; };
document.addEventListener("scroll", e => { const g = e.target.closest && e.target.closest(".ig-pics"); if (g) igSync(g); }, true);
document.addEventListener("click", e => { const b = e.target.closest(".ig-nav"); if (!b) return; e.stopPropagation();
  const g = b.parentElement.querySelector(".ig-pics"); g.scrollBy({left: (b.classList.contains("next") ? 1 : -1) * g.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}); setTimeout(() => igSync(g), 400); }, true);
document.addEventListener("click", e => { const d = e.target.closest(".ig-dots i"); if (!d) return; const box = d.closest(".sx"), g = box.querySelector(".ig-pics"); g.scrollTo({left: [...d.parentElement.children].indexOf(d) * g.clientWidth, behavior: "smooth"}); });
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
// ---------------------------------------------------------------- site config (staff edit it in the site editor; everyone loads it from the Worker)
const SECTIONS = {hero: "Banners", live: "Live bar", glance: "At a glance", social: "Social media", featured: "Featured", releases: "Release wall", lineup: "Artist lineup", comms: "Communities", latest: "Latest from artists", relnot: "Releases and notices", people: "At VIVID"};
const CUSTOM_TYPES = {text: "Text block", image: "Picture banner", links: "Buttons and links", picks: "Picked items"};
const TITLES = {glance: "Today on HUE", social: "On social", releases: "Releases", lineup: "The lineup", featured: "Featured", comms: "Communities", latest: "Latest from artists", relnot: "Releases|Notices", people: "At VIVID"};
const NAV = [["home", "Home", "#/"], ["feed", "Feed", "#/feed"], ["artists", "Artists", "#/artists"], ["releases", "Releases", "#/releases"], ["social", "Social", "#/social"], ["notices", "Notices", "#/notices"], ["live", "Live", "#/live"]];
const FONTS = {serif: ["Libre Caslon Text", "Playfair Display", "DM Serif Display", "Fraunces", "Bodoni Moda", "Cormorant Garamond", "Noto Serif KR"],
  sans: ["Manrope", "Inter", "Outfit", "Sora", "Space Grotesk", "Plus Jakarta Sans", "Noto Sans KR"]};
const THEMES = {wine: "VIVID wine", purple: "Purple night", rose: "Rose", dark: "Black", light: "Light"};
const SITE_DEFAULT = {v: 2,
  brand: {name: "hue", by: "by VIVID", mark: "swatches", footer: "HUE by VIVID · the home of VIVID Entertainment's artists"},
  look: {accent: "#8A2042", accent2: "#D4416E", accent3: "#4E1F8A", radius: 20, scale: 1, headFont: "Libre Caslon Text", bodyFont: "Manrope",
    light: {bg: "#F7F1F4", card: "#FFFFFF", ink: "#24101A"}, dark: {bg: "#170A11", card: "#22121B", ink: "#F4EAF0"}},
  nav: NAV.map(([id, label]) => ({id, label, on: true})),
  bar: {on: false, text: "", link: ""},
  eng: {auto: true, follow: true, artist: "solid", fan: "", official: "popular"},
  banner: {interval: 6, height: "m", slides: [{id: "s1", kind: "notice", on: true}, {id: "s2", kind: "release", on: true}, {id: "s3", kind: "welcome", on: true}]},
  sections: ["hero", "live", "glance", "social", "featured", "releases", "lineup", "comms", "latest", "relnot", "people"].map(id => ({id, on: !["latest", "relnot", "people"].includes(id), size: "m"})),
  featured: []};
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9);
function siteCfg(src) {
  const s = src || S.site || {}, c = clone(SITE_DEFAULT);
  if (s.v !== 2) {                       // the first editor's saves: keep what was set there
    if (s.look && s.look.accent) c.look.accent = s.look.accent;
    if (s.look) { c.look.radius = s.look.radius ?? c.look.radius; c.look.scale = s.look.scale ?? c.look.scale; }
    if (s.bar) Object.assign(c.bar, s.bar);
    if (Array.isArray(s.slides)) c.banner.slides = [...s.slides.filter(x => x && (x.title || x.text)).map(x => ({...x, id: uid(), kind: "custom", on: true})), ...(s.autoSlides === false ? [{id: "s3", kind: "welcome", on: true}] : c.banner.slides)];
    if (Array.isArray(s.sections)) { const k = s.sections.filter(x => SECTIONS[x.id]).map(x => ({...x, title: (s.titles || {})[x.id]})); c.sections = [...k, ...c.sections.filter(d => !k.some(x => x.id === d.id))]; }
    return c;
  }
  for (const k of ["brand", "bar", "banner", "eng"]) Object.assign(c[k], s[k] || {});
  Object.assign(c.look, s.look || {}); c.look.light = {...SITE_DEFAULT.look.light, ...((s.look || {}).light || {})}; c.look.dark = {...SITE_DEFAULT.look.dark, ...((s.look || {}).dark || {})};
  if (Array.isArray(s.nav)) c.nav = [...s.nav.filter(n => NAV.some(x => x[0] === n.id)), ...c.nav.filter(d => !s.nav.some(n => n.id === d.id))];
  if (Array.isArray(s.sections)) { const L = s.sections.filter(x => SECTIONS[x.id] || CUSTOM_TYPES[x.type]);
    for (const d of c.sections) if (!L.some(x => x.id === d.id)) { const at = {glance: "live", social: "glance", releases: "featured", lineup: "releases"}[d.id], i = at ? L.findIndex(x => x.id === at) : -1;
      if (i >= 0) L.splice(i + 1, 0, d); else L.push(d); }
    c.sections = L; }
  if (Array.isArray(s.featured)) c.featured = s.featured;
  return c;
}
const PREF_DEFAULT = {theme: "light", accent: "", corners: "", size: "m", density: "comfy", motion: "full", feedTab: "artist", fans: true};
const prefs = () => { try { return {...PREF_DEFAULT, ...JSON.parse(localStorage.getItem("hue-prefs") || "{}")}; } catch { return {...PREF_DEFAULT}; } };
function savePrefs(p) { try { localStorage.setItem("hue-prefs", JSON.stringify(p)); } catch {} applyLook(); }
const hex = v => /^#[0-9a-f]{6}$/i.test(v || "");
function shade(h, f) { const n = parseInt(h.slice(1), 16), m = v => Math.max(0, Math.min(255, Math.round(v * f)));
  return "#" + [m(n >> 16), m(n >> 8 & 255), m(n & 255)].map(v => v.toString(16).padStart(2, "0")).join(""); }
const fontsLoaded = new Set(["Libre Caslon Text", "Manrope"]);
function loadFont(f) {
  if (!f || fontsLoaded.has(f)) return; fontsLoaded.add(f);
  const l = document.createElement("link"); l.rel = "stylesheet";
  l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, "+")}:ital,wght@0,400;0,600;0,700;0,800;1,400&display=swap`;
  document.head.appendChild(l);
}
function applyLook(cfg) {
  const c = cfg || (S.editing && S.draft) || siteCfg(), p = prefs(), r = document.documentElement, L = c.look;
  const acc = hex(p.accent) ? p.accent : hex(L.accent) ? L.accent : "#8A2042";
  const dark = p.theme === "dark" || (p.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches), pal = dark ? L.dark : L.light;
  const set = (k, v) => r.style.setProperty(k, v);
  set("--wine", acc); set("--wine-d", shade(acc, .85)); set("--rose", hex(L.accent2) ? L.accent2 : "#D4416E"); set("--indigo", hex(L.accent3) ? L.accent3 : "#4E1F8A");
  set("--grad", `linear-gradient(135deg, ${shade(acc, .88)}, var(--rose) 45%, var(--indigo) 82%)`);
  set("--blush", hex(pal.bg) ? pal.bg : dark ? "#170A11" : "#F7F1F4"); set("--card", hex(pal.card) ? pal.card : dark ? "#22121B" : "#FFFFFF"); set("--ink", hex(pal.ink) ? pal.ink : dark ? "#F4EAF0" : "#24101A");
  const rad = {square: 0, soft: 10, round: 20}[p.corners] ?? Math.max(0, Math.min(32, +L.radius || 0));
  set("--r", rad + "px"); set("--r2", Math.round(rad * .7) + "px"); set("--pill", p.corners === "square" ? "0px" : p.corners === "soft" ? "10px" : rad === 0 ? "0px" : "999px");
  loadFont(L.headFont); loadFont(L.bodyFont);
  set("--serif", `"${L.headFont || "Libre Caslon Text"}", Georgia, serif`); set("--sans", `"${L.bodyFont || "Manrope"}", system-ui, sans-serif`);
  r.dataset.theme = dark ? "dark" : "light"; r.dataset.density = p.density; r.dataset.motion = p.motion;
  set("--zoom", ({s: .9, m: 1, l: 1.12, xl: 1.25}[p.size] || 1) * Math.max(.8, Math.min(1.3, +L.scale || 1)));
  $('meta[name="theme-color"]').content = dark ? (hex(L.dark.bg) ? L.dark.bg : "#170A11") : acc;
  renderChrome(c);
}
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => applyLook());
// header logo, menu and footer come from the config too
function renderChrome(c) {
  const b = c.brand, mark = b.mark === "prism" ? `<span class="pm" aria-hidden="true"><i></i><i></i><i></i></span>` : b.mark === "none" ? "" : `<span class="sw" aria-hidden="true"><i></i><i></i><i></i></span>`;
  $(".lock").innerHTML = `${mark}<span class="lock-hue">${esc(b.name || "hue")}</span>${b.by ? `<span class="lock-by">${esc(b.by)}</span>` : ""}`;
  $(".lock").setAttribute("aria-label", `${b.name || "hue"} ${b.by || ""}, home`);
  const cur = $(".topnav a.on")?.dataset.nav;
  $(".topnav").innerHTML = c.nav.filter(n => n.on).map(n => { const d = NAV.find(x => x[0] === n.id); return `<a href="${d[2]}" data-nav="${n.id}"${n.id === cur ? ' class="on"' : ""}>${esc(n.label || d[1])}</a>`; }).join("");
  $$(".tabbar [data-nav]").forEach(a => { const n = c.nav.find(x => x.id === a.dataset.nav); if (n) { a.hidden = !n.on; a.querySelector("span").textContent = n.label; a.setAttribute("aria-label", n.label); } });
  $("#foot").innerHTML = b.footer ? `<p>${esc(b.footer)}</p>` : "";
}

// ---------------------------------------------------------------- banners (Weverse-style carousel)
const firstLine = p => plain(p.title || (p.text || "").split("\n").find(l => plain(l)) || "");
const restText = p => (p.text || "").split("\n").map(plain).filter(Boolean).slice(p.title ? 0 : 1).join(" · ");
function slideData(x) {
  const H = S.home || {}, n = (H.n || {posts: []}).posts, rel = (H.rel || {posts: []}).posts, o = {...x};
  const base = (() => {
    if (x.kind === "notice" && n[0]) return {eyebrow: `From the label · ${n[0].author}`, title: firstLine(n[0]).slice(0, 80), text: restText(n[0]).slice(0, 170), href: `#/p/${n[0].id}`, cta: "Read the notice", img: n[0].media[0]};
    if (x.kind === "release" && rel[0]) return {eyebrow: "New release", title: firstLine(rel[0]).slice(0, 80), text: rel[0].author, href: `#/p/${rel[0].id}`, cta: "See the release", img: rel[0].media[0]};
    if (x.kind === "welcome") return {eyebrow: "Welcome to HUE", title: "Live in colour.", text: "Posts, lives, releases and notices from VIVID's artists, straight from the server.", href: S.me ? "#/feed" : "#/signin", cta: S.me ? "Open your feed" : "Sign in with Discord", side: "vivid-ent.jpg"};
    if (x.kind === "artist") { const a = artist(x.ref); return a && {eyebrow: a.position || "Artist", title: a.name, text: a.notes ? plain(a.notes).slice(0, 160) : "", href: `#/a/${a.slug}`, cta: `Meet ${a.name.split(" ").slice(-1)[0]}`, img: a.image}; }
    if (x.kind === "space") { const s = space(x.ref); return s && {eyebrow: s.kind === "solo" ? "Soloist" : "Group", title: spaceName(s), text: "", href: `#/s/${s.id}`, cta: "Visit the community", img: s.image}; }
    if (x.kind === "post") { const p = (H.pins || {})[x.ref]; return p && {eyebrow: p.author, title: firstLine(p).slice(0, 80), text: restText(p).slice(0, 170), href: `#/p/${p.id}`, cta: "Open the post", img: p.media[0]}; }
    if (x.kind === "custom") return {};
    return null;
  })();
  if (!base) return null;
  for (const k of ["eyebrow", "title", "text", "cta", "href", "img"]) if (o[k]) base[k] = o[k];
  if (!base.title && !base.text && !base.img) return null;
  const side = x.hideSide ? "" : x.side || base.side || "";
  return {...base, side, theme: x.theme || "wine", align: x.align || "left", bg: x.bg || "theme", g1: x.g1, g2: x.g2, g3: x.g3, angle: x.angle ?? 120, solid: x.solid,
    posX: x.posX ?? 50, posY: x.posY ?? 50, zoom: x.zoom ?? 1, dim: x.dim, ink: x.ink || ""};
}
function bannerHtml(c, size) {
  const slides = c.banner.slides.filter(x => x.on !== false).map(slideData).filter(Boolean);
  if (!slides.length) return S.editing ? `<div class="panel empty">No banners turned on. Add one in the editor under Banners.</div>` : "";
  return `<section class="bn bn-${c.banner.height || "m"}" aria-roledescription="carousel" aria-label="Featured" data-iv="${Math.max(3, Math.min(20, +c.banner.interval || 6))}">
    <div class="bn-track">${slides.map((x, i) => `<div class="bn-slide th-${esc(x.theme)} al-${esc(x.align)}${x.img ? " has-img" : ""}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}" ${i ? 'aria-hidden="true"' : ""} style="${x.bg === "gradient" && hex(x.g1) ? `background:linear-gradient(${+x.angle || 0}deg, ${x.g1}, ${hex(x.g2) ? x.g2 : x.g1}${hex(x.g3) ? ", " + x.g3 : ""});` : x.bg === "solid" && hex(x.solid) ? `background:${x.solid};` : ""}${x.ink === "dark" ? "color:#24101A;" : ""}">
      ${x.img ? `<img class="bn-bg" src="${esc(x.img)}" alt="" ${i ? 'loading="lazy"' : ""} style="object-position:${+x.posX}% ${+x.posY}%;transform:scale(${Math.max(1, Math.min(3, +x.zoom || 1))});transform-origin:${+x.posX}% ${+x.posY}%">` : ""}<div class="bn-shade"${x.dim != null && x.dim !== "" ? ` style="background:rgba(${x.ink === "dark" ? "255,255,255" : "0,0,0"},${Math.max(0, Math.min(90, +x.dim)) / 100})"` : ""}></div>
      <div class="bn-in"><div class="bn-txt${x.ink === "dark" ? " ink-dark" : ""}">${x.eyebrow ? `<div class="eyebrow">${esc(x.eyebrow)}</div>` : ""}${x.title ? `<h1>${esc(x.title)}</h1>` : ""}${x.text ? `<p>${esc(x.text)}</p>` : ""}
        ${x.cta && x.href ? `<div class="acts"><a class="btn silver" href="${esc(x.href)}"${/^https?:/.test(x.href) ? ' target="_blank" rel="noopener"' : ""}>${esc(x.cta)}</a></div>` : ""}</div>
        ${x.side && (!x.img || x.side !== "vivid-ent.jpg") ? `<img class="bn-side${x.side === "vivid-ent.jpg" || x.sideFit === "cover" ? " boxed" : ""}" src="${esc(x.side)}" alt="">` : ""}</div></div>`).join("")}</div>
    ${slides.length > 1 ? `<button class="bn-arrow prev" type="button" aria-label="Previous banner">‹</button><button class="bn-arrow next" type="button" aria-label="Next banner">›</button>
      <div class="bn-dots">${slides.map((x, i) => `<button type="button" aria-label="Banner ${i + 1}" aria-current="${!i}" data-i="${i}"></button>`).join("")}</div>` : ""}</section>`;
}
function bindBanner() {
  const bn = $(".bn"); if (!bn) return;
  const track = $(".bn-track", bn), slides = $$(".bn-slide", bn), dots = $$(".bn-dots button", bn), n = slides.length;
  let cur = 0, timer = null, paused = false;
  const go = i => { cur = (i + n) % n; track.style.transform = `translateX(${-100 * cur}%)`;
    slides.forEach((s, k) => s.setAttribute("aria-hidden", k !== cur)); dots.forEach((d, k) => d.setAttribute("aria-current", k === cur)); };
  const still = prefs().motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches || S.editing;
  const tick = () => { clearInterval(timer); if (n > 1 && !still) timer = setInterval(() => { if (!document.contains(bn)) return clearInterval(timer); if (!paused) go(cur + 1); }, +bn.dataset.iv * 1000); };
  $(".prev", bn)?.addEventListener("click", () => { go(cur - 1); tick(); }); $(".next", bn)?.addEventListener("click", () => { go(cur + 1); tick(); });
  dots.forEach(d => d.onclick = () => { go(+d.dataset.i); tick(); });
  bn.onmouseenter = () => paused = true; bn.onmouseleave = () => paused = false; bn.onfocusin = () => paused = true; bn.onfocusout = () => paused = false;
  let x0 = null;
  bn.addEventListener("pointerdown", e => { x0 = e.clientX; }, {passive: true});
  bn.addEventListener("pointerup", e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 45) { go(cur + (dx < 0 ? 1 : -1)); tick(); } }, {passive: true});
  bn.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, {passive: true});
  bn.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 45) { go(cur + (dx < 0 ? 1 : -1)); tick(); } }, {passive: true});
  go(0); tick();
}

// ---------------------------------------------------------------- home
async function pgHome() {
  const c = siteCfg(), pinIds = [...c.featured.filter(f => f.kind === "post").map(f => f.ref), ...c.banner.slides.filter(x => x.kind === "post").map(x => x.ref)];
  const [n, wv, rel, live, tr, sns, ...pins] = await Promise.all([api("/feed?section=notice&limit=4").catch(() => ({posts: []})), api("/feed?section=weverse&kind=artist&limit=8").catch(() => ({posts: []})),
    api("/feed?section=release&limit=8").catch(() => ({posts: []})), api("/live").catch(() => ({live: null})), api("/trending").catch(() => ({posts: [], tags: []})), api("/feed?section=sns&limit=10").catch(() => ({posts: []})), ...[...new Set(pinIds)].map(id => api("/post?id=" + encodeURIComponent(id)).then(r => r.post).catch(() => null))]);
  S.home = {n, wv, rel, live, tr, sns, pins: Object.fromEntries(pins.filter(Boolean).map(p => [p.id, p]))};
  if (S.editAfter && S.me && S.me.staff) { S.editAfter = false; startEditing(); return; }
  renderHome();
}
function featuredItem(f) {
  if (f.kind === "post") { const p = S.home.pins[f.ref]; if (!p) return null; return {href: `#/p/${p.id}`, img: f.img || p.media[0] || p.avatar, title: f.title || firstLine(p).slice(0, 70) || "Post", sub: p.author}; }
  if (f.kind === "artist") { const a = artist(f.ref); if (!a) return null; return {href: `#/a/${a.slug}`, img: f.img || a.image, title: f.title || a.name, sub: a.position || "Artist"}; }
  if (f.kind === "space") { const s = space(f.ref); if (!s) return null; return {href: `#/s/${s.id}`, img: f.img || s.image, title: f.title || spaceName(s), sub: s.kind === "solo" ? "Soloist" : "Group"}; }
  if (f.kind === "link" && (f.title || f.href)) return {href: f.href || "#/", img: f.img, title: f.title || f.href, sub: f.sub || ""};
  return null;
}
const cardRow = items => `<div class="hrow">${items.map(x => `<a class="feat" href="${esc(x.href)}"${/^https?:/.test(x.href) ? ' target="_blank" rel="noopener"' : ""}><span class="feat-ph">${x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy">` : esc(initials(x.title))}</span><b>${esc(x.title)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</a>`).join("")}</div>`;
const head = (t, link, label, id) => `<div class="hsec-h"><h2 class="h">${esc(t)}</h2>${link ? `<a href="${link}">${label}</a>` : ""}</div>`;
const BUILD = {
  hero: (x, c) => bannerHtml(c),
  // the dashboard: notices and what's live on the left, the newest artist posts in the middle, you (or trending) on the right
  glance(x) { const {n, wv, live, tr} = S.home, L = live.live;
    const ntc = n.posts.slice(0, 3).map(p => `<a class="gl-ntc" href="#/p/${esc(p.id)}"><small>${ago(p.ts)}</small><b>${esc(firstLine(p).slice(0, 80) || "Notice")}</b></a>`).join("") || `<p class="sub">No notices right now.</p>`;
    const posts = wv.posts.slice(0, 5).map(p => { const a = artist(p.artist) || {name: p.author}; return `<a class="gl-post" href="#/p/${esc(p.id)}">${av(a.name, a.image || p.avatar)}<span><b>${esc(a.name)}</b><small>${ago(p.ts)}</small><em>${esc(firstLine(p).slice(0, 110))}</em></span>${p.media[0] ? `<i style="background-image:url('${esc(p.media[0])}')"></i>` : ""}</a>`; }).join("") || `<p class="sub">Artist posts show up here.</p>`;
    const me = S.me ? `<div class="gl-box gl-me"><h3>Your HUE</h3>${(S.me.artists || []).length ? `<div class="gl-mine">${S.me.artists.slice(0, 4).map(sl => { const a = artist(sl); return a ? `<a href="#/a/${esc(a.slug)}">${av(a.name, a.image)}<span>${esc(a.name)}</span></a>` : ""; }).join("")}</div>` : `<p class="sub">You don't have an artist yet.</p>`}
        <div class="gl-acts"><a class="btn sm" href="#/write">Write a post</a><a class="btn ghost sm" href="#/messages">Messages</a><a class="btn ghost sm" href="#/accounts">Fan accounts</a></div></div>`
      : `<div class="gl-box gl-me"><h3>Join in</h3><p class="sub">Sign in with Discord to post as your artists, comment, like and keep fan accounts.</p><a class="btn sm" href="#/signin">Sign in with Discord</a></div>`;
    const trend = (tr.posts || []).slice(0, 3).map((p, i) => `<a class="gl-tr" href="#/p/${esc(p.id)}"><span>${i + 1}</span><b>${esc(firstLine(p).slice(0, 60) || "Post")}</b><small>${esc(p.author)} · ♡ ${p.likes}</small></a>`).join("");
    return `<div class="hsec-h"><h2 class="h">${esc(x.title || TITLES.glance)}</h2><span class="gl-date">${new Date().toLocaleDateString(undefined, {weekday: "long", day: "numeric", month: "long"})}</span></div>
      <div class="gl">
        <div class="gl-col">${L ? `<a class="gl-live" href="#/live"><i class="dot"></i><span><b>${esc((artist(L.artist) || {}).name || L.author)} is live</b><small>${esc(plain(L.text).slice(0, 60))}</small></span><em>Join</em></a>` : `<div class="gl-box gl-off"><b>Nobody's live</b><small>Live streams appear here the moment they start.</small></div>`}
          <div class="gl-box"><h3>Notices <a href="#/notices">All</a></h3>${ntc}</div></div>
        <div class="gl-box gl-feed"><h3>From the artists <a href="#/feed">Open the feed</a></h3>${posts}</div>
        <div class="gl-col">${me}${trend ? `<div class="gl-box"><h3>Trending <a href="#/social">Social</a></h3>${trend}${(tr.tags || []).length ? `<div class="gl-tags">${tr.tags.slice(0, 5).map(t => `<span>${esc(t.tag)}</span>`).join("")}</div>` : ""}</div>` : ""}</div>
      </div>`; },
  // the newest posts from Instagram, X, TikTok and YouTube as a strip of tiles
  social(x) { const ps = (S.home.sns || {posts: []}).posts; if (!ps.length) return S.editing ? head(x.title || TITLES.social) + `<div class="panel empty">Social posts appear here.</div>` : "";
    return head(x.title || TITLES.social, "#/social", "Open Social") + `<div class="so-row">${ps.slice(0, 10).map(p => { const sp = space(p.space) || {}, pl = sp.platform || "", a = p.artist && artist(p.artist), name = a ? a.name : p.author, m = (p.media || [])[0], vid = m && /\.(mp4|webm|mov)(\?|$)/i.test(m);
      return `<a class="so pl-${esc(pl)}" href="#/p/${esc(p.id)}"><span class="so-m${m ? "" : " txt"}"${m && !vid ? ` style="background-image:url('${esc(m)}')"` : ""}>${vid ? `<video src="${esc(m)}" muted playsinline preload="metadata"></video>` : ""}${m ? "" : `<em>${esc(plain(p.text || "").slice(0, 140))}</em>`}<i class="so-pl">${esc(PLAT[pl] || "Social")}</i>${(p.media || []).length > 1 ? `<i class="so-n">1/${p.media.length}</i>` : ""}</span>
        <span class="so-by">${av(name, p.avatar || (a && a.image) || "")}<span><b>${esc(name)}</b><small>${ago(p.ts)} · ♡ ${nfmt(p.likes || 0)}</small></span></span>${m && p.text ? `<span class="so-tx">${esc(plain(p.text).slice(0, 90))}</span>` : ""}</a>`; }).join("")}</div>`; },
  // releases as a wall of covers, newest first and big
  releases(x) { const ps = S.home.rel.posts; if (!ps.length) return S.editing ? head(x.title || TITLES.releases) + `<div class="panel empty">Teasers, debuts and comebacks appear here.</div>` : "";
    const [a, ...rest] = ps;
    const card = (p, big) => { const ar = artist(p.artist) || {name: p.author}; return `<a class="rw${big ? " big" : ""}" href="#/p/${esc(p.id)}"><span class="rw-cov"${p.media[0] ? ` style="background-image:url('${esc(p.media[0])}')"` : ""}>${p.media[0] ? "" : `<b>${esc(firstLine(p).slice(0, 24))}</b>`}</span>
      <span class="rw-t"><small>${esc(ar.name)} · ${ago(p.ts)}</small><b>${esc(firstLine(p).slice(0, big ? 90 : 50) || "Release")}</b></span></a>`; };
    return head(x.title || TITLES.releases, "#/releases", "All releases") + `<div class="rw-grid">${card(a, true)}<div class="rw-rest">${rest.slice(0, 6).map(p => card(p)).join("")}</div></div>`; },
  // every artist, big, grouped
  lineup(x) { const A = artistsOnly(); if (!A.length) return "";
    const groups = {}; A.forEach(a => { const g = (a.spaces || []).map(space).find(s => s && s.section === "weverse" && s.kind !== "solo"); (groups[g ? spaceName(g) : "Soloists"] ||= []).push(a); });
    return head(x.title || TITLES.lineup, "#/artists", "All artists") + `<div class="lu">${Object.entries(groups).map(([g, L]) => `<div class="lu-g"><h3>${esc(g)} <small>${L.length}</small></h3><div class="lu-row">${L.map(a => `<a class="lu-a" href="#/a/${esc(a.slug)}"><span class="lu-ph">${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : av(a.name, "")}</span><b>${esc(a.name)}</b><small>${esc(a.position || "")}</small></a>`).join("")}</div></div>`).join("")}</div>`; },
  live() { const L = S.home.live.live; if (!L) return S.editing ? `<div class="panel empty">The live bar shows here while someone is live.</div>` : "";
    return `<a class="livebar" href="#/live"><i class="dot"></i><b>${esc((artist(L.artist) || {}).name || L.author)} is live</b><span>${esc(plain(L.text).slice(0, 80))}</span><em>Join</em></a>`; },
  featured(x, c) { const items = c.featured.map(featuredItem).filter(Boolean);
    if (!items.length) return S.editing ? head(x.title || TITLES.featured) + `<div class="panel empty">Nothing featured yet. Use "Feature on Home" on any post, artist or community, or add items under Featured in the editor.</div>` : "";
    return head(x.title || TITLES.featured) + cardRow(items); },
  comms(x) { const comms = (S.D.spaces || []).filter(s => s.section === "weverse");
    return head(x.title || TITLES.comms, "#/artists", "See all") + (comms.length ? `<div class="hrow">${comms.map(s => `<a class="comm" href="#/s/${esc(s.id)}"><span class="comm-ph">${s.image ? `<img src="${esc(s.image)}" alt="">` : esc(initials(spaceName(s)))}</span><b>${esc(spaceName(s))}</b><small>${s.kind === "solo" ? "Soloist" : "Group"}</small></a>`).join("")}</div>`
      : `<div class="panel empty"><b>No communities yet</b>Each group and soloist gets one when their [WEVERSE] thread opens in the server.</div>`); },
  latest(x) { const ps = S.home.wv.posts;
    return head(x.title || TITLES.latest, "#/feed", "Open the feed") + (ps.length ? `<div class="hrow">${ps.map(p => { const a = artist(p.artist) || {name: p.author}; return `<a class="mini" href="#/p/${esc(p.id)}">${p.media[0] ? `<span class="mini-ph" style="background-image:url('${esc(p.media[0])}')"></span>` : ""}<span class="mini-hd">${av(a.name, p.avatar || a.image)}<span><b>${esc(a.name)}</b><small>${ago(p.ts)}</small></span></span><span class="mini-tx">${esc(firstLine({text: (p.text || "").replace(/^\*[\d.]+\*\n/, "")}).slice(0, 140))}</span><span class="mini-ft">♡ ${p.likes} · ${p.comments} comments</span></a>`; }).join("")}</div>`
      : `<div class="panel empty"><b>Nothing yet</b>Artist posts from the Weverse threads show up here.</div>`); },
  relnot(x) { const {rel, n} = S.home, tt = (x.title || TITLES.relnot).split("|");
    const list = (ps, ntc, empty) => `<div class="panel"><div class="upc">${ps.length ? ps.slice(0, 5).map(p => `<a href="#/p/${esc(p.id)}"><i${ntc ? ' class="ntc"' : p.media[0] ? ` style="background-image:url('${esc(p.media[0])}')"` : ""}></i><span><b>${esc(firstLine(p).slice(0, 60) || "Post")}</b><small>${esc(p.author)} · ${ago(p.ts)}</small></span></a>`).join("") : `<span class="sub">${empty}</span>`}</div></div>`;
    return `<div class="hgrid"><div>${head(tt[0] || "Releases", "#/releases", "All releases")}${list(rel.posts, false, "Teasers, debuts and comebacks appear here.")}</div><div>${head(tt[1] || "Notices", "#/notices", "All notices")}${list(n.posts, true, "Nothing from the label yet.")}</div></div>`; },
  people(x) { const people = [...artistsOnly(), ...staffOnly()]; if (!people.length) return "";
    return head(x.title || TITLES.people, "#/artists", "Everyone") + `<div class="hrow ppl">${people.map(a => `<a class="story" href="#/a/${esc(a.slug)}"><span class="ring">${av(a.name, a.image)}</span><span>${esc(a.name)}</span></a>`).join("")}</div>`; },
  // custom sections staff add
  text: x => `<div class="cblock panel">${x.title ? `<h2 class="h">${esc(x.title)}</h2>` : ""}${x.body ? `<div class="post-body">${md(x.body)}</div>` : ""}${x.cta && x.href ? `<a class="btn" href="${esc(x.href)}" style="margin-top:14px">${esc(x.cta)}</a>` : ""}</div>`,
  image: x => x.img ? `<a class="cimg"${x.href ? ` href="${esc(x.href)}"` : ""}><img src="${esc(x.img)}" alt="${esc(x.title || "")}">${x.title || x.body ? `<span class="cimg-t">${x.title ? `<b>${esc(x.title)}</b>` : ""}${x.body ? `<small>${esc(x.body)}</small>` : ""}</span>` : ""}</a>` : (S.editing ? `<div class="panel empty">Add a picture to this banner in the editor.</div>` : ""),
  links: x => `${x.title ? head(x.title) : ""}<div class="clinks">${(x.items || []).filter(i => i.label).map(i => `<a class="btn ghost" href="${esc(i.href || "#/")}"${/^https?:/.test(i.href || "") ? ' target="_blank" rel="noopener"' : ""}>${esc(i.label)}</a>`).join("") || (S.editing ? `<span class="sub">Add buttons in the editor.</span>` : "")}</div>`,
  picks(x) { const items = (x.items || []).map(featuredItem).filter(Boolean); return items.length ? (x.title ? head(x.title) : "") + cardRow(items) : (S.editing ? `${head(x.title || "Picks")}<div class="panel empty">Add items in the editor.</div>` : ""); },
};
function renderHome() {
  const c = S.editing ? S.draft : siteCfg(), staff = S.me && S.me.staff;
  applyLook(c);
  const bar = c.bar.on && c.bar.text ? `<a class="annbar" ${c.bar.link ? `href="${esc(c.bar.link)}"` : ""}>${esc(c.bar.text)}</a>` : "";
  app.innerHTML = (S.editing ? editorBar() : "") + bar + c.sections.filter(x => x.on || S.editing).map((x, i) => {
    const kind = SECTIONS[x.id] ? x.id : x.type, inner = (BUILD[kind] || (() => ""))(x, c);
    if (!inner && !S.editing) return "";
    const name = SECTIONS[x.id] || (CUSTOM_TYPES[x.type] + (x.title ? ` · ${x.title}` : ""));
    const tools = S.editing ? `<div class="ed-tools" role="toolbar" aria-label="${esc(name)}"><span class="ed-grip" aria-hidden="true">⠿</span><b>${esc(name)}</b>
      <button type="button" data-ed="up" data-i="${i}" aria-label="Move up"${i ? "" : " disabled"}>↑</button><button type="button" data-ed="down" data-i="${i}" aria-label="Move down"${i < c.sections.length - 1 ? "" : " disabled"}>↓</button>
      <span class="ed-seg" role="group" aria-label="Size">${["s", "m", "l"].map(z => `<button type="button" data-ed="size" data-z="${z}" data-i="${i}" aria-pressed="${(x.size || "m") === z}">${z.toUpperCase()}</button>`).join("")}</span>
      <button type="button" data-ed="edit" data-i="${i}">Edit</button><button type="button" data-ed="toggle" data-i="${i}">${x.on ? "Hide" : "Show"}</button>${SECTIONS[x.id] ? "" : `<button type="button" data-ed="del" data-i="${i}">Delete</button>`}</div>` : "";
    return `<section class="hsec sz-${x.size || "m"}${x.on ? "" : " ed-off"}${S.editing ? " ed" : ""}" data-sec="${esc(x.id)}" ${S.editing ? `draggable="true" data-i="${i}"` : ""}>${tools}${inner}</section>`;
  }).join("") + (S.editing ? `<button class="btn ghost ed-add" type="button" id="edadd">+ Add a section</button>` : "") + (staff && !S.editing ? `<button class="ed-fab" type="button" id="edgo">Edit the site</button>` : "");
  bindBanner();
  $("#edgo") && ($("#edgo").onclick = startEditing);
  if (S.editing) bindEditor();
}
function startEditing() { S.editing = true; S.draft = siteCfg(); S.edTab = S.edTab || "banner"; renderHome(); }

// ---------------------------------------------------------------- the staff editor
function editorBar() {
  return `<div class="edbar" role="region" aria-label="Site editor"><div><b>Editing the site</b><span>Drag sections, use the arrows and S/M/L, or open the full editor. Nothing is public until you save.</span></div>
    <div class="row"><button class="btn silver sm" type="button" id="edopen">Open the full editor</button><button class="btn ghost sm" type="button" id="edreset">Reset everything</button>
    <button class="btn ghost sm" type="button" id="edx">Discard</button><button class="btn sm" type="button" id="edsave">Save for everyone</button></div></div>`;
}
function bindEditor() {
  const d = S.draft, re = () => renderHome();
  app.onclick = e => {
    const b = e.target.closest("[data-ed]"); if (!b) return;
    const i = +b.dataset.i, L = d.sections, act = b.dataset.ed;
    if (act === "up" && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
    if (act === "down" && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
    if (act === "size") L[i].size = b.dataset.z;
    if (act === "toggle") L[i].on = !L[i].on;
    if (act === "del" && confirm("Delete this section?")) L.splice(i, 1);
    if (act === "edit") { S.edTab = L[i].id === "hero" ? "banner" : L[i].id === "featured" ? "featured" : "home"; S.edFocus = L[i].id; return openEditor(); }
    re();
  };
  let from = null;
  $$("[data-sec][draggable]").forEach(el => {
    el.ondragstart = e => { from = +el.dataset.i; el.classList.add("ed-drag"); e.dataTransfer.effectAllowed = "move"; };
    el.ondragend = () => el.classList.remove("ed-drag");
    el.ondragover = e => { e.preventDefault(); el.classList.add("ed-over"); };
    el.ondragleave = () => el.classList.remove("ed-over");
    el.ondrop = e => { e.preventDefault(); const to = +el.dataset.i; if (from === null || from === to) return re(); const [m] = d.sections.splice(from, 1); d.sections.splice(to, 0, m); from = null; re(); };
  });
  $("#edx").onclick = () => { S.editing = false; S.draft = null; re(); };
  $("#edreset").onclick = () => { if (confirm("Put the whole site back to how it started: banners, sections, colours, fonts, menu and logo text? Nothing is saved until you press Save.")) { S.draft = clone(SITE_DEFAULT); re(); } };
  $("#edsave").onclick = saveSite;
  $("#edopen").onclick = () => openEditor();
  $("#edadd").onclick = () => { S.edTab = "home"; openEditor("add"); };
}
async function saveSite(e) {
  const btn = e && e.target; if (btn) btn.disabled = true;
  try { await api("/site", {method: "POST", body: JSON.stringify({site: S.draft}, (k, v) => k === "_open" ? undefined : v)}); S.site = S.draft; S.editing = false; S.draft = null; $(".drawer")?.remove(); toast("Saved. Everyone sees the new site now."); renderHome(); }
  catch (err) { toast(err.message); if (btn) btn.disabled = false; }
}
async function uploadPic(file) {
  if (!file) return "";
  toast("Uploading the picture…");
  const r = await api("/upload", {method: "POST", body: file, headers: {"Content-Type": file.type}});
  toast("Picture added."); return r.url;
}
// one field helper for the editor forms: data-path is where the value lives in the draft
const fld = (label, path, val, o = {}) => {
  const id = "f" + uid(), v = esc(val ?? "");
  if (o.type === "area") return `<label for="${id}">${label}<textarea class="inp" id="${id}" data-path="${path}" maxlength="${o.max || 600}" rows="${o.rows || 3}">${v}</textarea></label>`;
  if (o.type === "select") return `<label for="${id}">${label}<select class="inp" id="${id}" data-path="${path}">${o.opts.map(([k, t]) => `<option value="${esc(k)}"${String(val) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
  if (o.type === "color") return `<label for="${id}" class="colf">${label}<span class="row"><input type="color" id="${id}" data-path="${path}" value="${v}"><code>${v}</code></span></label>`;
  if (o.type === "range") return `<label for="${id}">${label} <output>${o.show ? o.show(val) : v}</output><input type="range" id="${id}" data-path="${path}"${o.u != null ? ` data-u="${o.u}"` : ""} min="${o.min}" max="${o.max}" step="${o.step}" value="${v}"></label>`;
  if (o.type === "check") return `<label class="chk"><input type="checkbox" data-path="${path}"${val ? " checked" : ""}> ${label}</label>`;
  if (o.type === "img") return `<label for="${id}">${label}<span class="imgf">${val ? `<img src="${v}" alt="">` : ""}<input class="inp" id="${id}" data-path="${path}" value="${v}" placeholder="Paste a picture link, or upload"><span class="row"><label class="btn ghost sm upl">Upload<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-up="${path}" hidden></label>${val ? `<button type="button" class="lnk" data-clear="${path}">Remove picture</button>` : ""}</span></span></label>`;
  return `<label for="${id}">${label}<input class="inp" id="${id}" data-path="${path}" value="${v}" maxlength="${o.max || 140}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}></label>`;
};
const getP = (o, p) => p.split(".").reduce((a, k) => a == null ? a : a[k], o);
function setP(o, p, v) { const ks = p.split("."), last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; }
const KIND_OPTS = [["custom", "My own banner"], ["notice", "Latest VIVID notice"], ["release", "Latest release"], ["welcome", "Welcome to HUE"], ["artist", "An artist or staff member"], ["space", "A community"], ["post", "A post"]];
const pickOpts = kind => kind === "artist" ? (S.D.artists || []).map(a => [a.slug, a.name]) : kind === "space" ? (S.D.spaces || []).filter(s => s.section === "weverse").map(s => [s.id, spaceName(s)]) : [];
const ED_TABS = [["banner", "Banners"], ["home", "Home sections"], ["featured", "Featured"], ["look", "Colours and fonts"], ["brand", "Logo, menu and footer"], ["bar", "Announcement bar"], ["eng", "Likes and comments"]];
function edTabHtml(t, d) {
  if (t === "banner") return `<p class="note">These swipe across the top of Home. Pick what each one shows: your own text and picture, or something live from HUE. Text you type overrides what's pulled in automatically.</p>
    <div class="g2">${fld("Change every (seconds)", "banner.interval", d.banner.interval, {type: "range", min: 3, max: 15, step: 1, show: v => v + "s"})}${fld("Height", "banner.height", d.banner.height, {type: "select", opts: [["s", "Short"], ["m", "Medium"], ["l", "Tall"], ["xl", "Full screen"]]})}</div>
    ${d.banner.slides.map((x, i) => `<fieldset class="slide-ed${x.on === false ? " off" : ""}"><legend>Banner ${i + 1}${x.on === false ? " (hidden)" : ""}</legend><div class="pv-tabs" role="group" aria-label="Preview size"><button type="button" data-pvm="web" aria-pressed="${(S.pvMode || "web") === "web"}">Web</button><button type="button" data-pvm="mobile" aria-pressed="${S.pvMode === "mobile"}">Mobile</button></div><div class="bn-prev${S.pvMode === "mobile" ? " mob" : ""}" data-pv="${i}" aria-label="Preview of banner ${i + 1}"></div>
      <div class="row ed-mini"><button type="button" data-sl="up" data-i="${i}"${i ? "" : " disabled"} aria-label="Move up">↑</button><button type="button" data-sl="down" data-i="${i}"${i < d.banner.slides.length - 1 ? "" : " disabled"} aria-label="Move down">↓</button><button type="button" data-sl="toggle" data-i="${i}">${x.on === false ? "Show" : "Hide"}</button><button type="button" data-sl="del" data-i="${i}">Delete</button></div>
      <div class="g2">${fld("Shows", `banner.slides.${i}.kind`, x.kind, {type: "select", opts: KIND_OPTS})}${["artist", "space"].includes(x.kind) ? fld("Which one", `banner.slides.${i}.ref`, x.ref, {type: "select", opts: [["", "Pick…"], ...pickOpts(x.kind)]}) : x.kind === "post" ? fld("Post link or ID", `banner.slides.${i}.ref`, x.ref, {ph: "Use “Put in the banner” on a post"}) : "<span></span>"}</div>
      ${fld("Small line above the headline", `banner.slides.${i}.eyebrow`, x.eyebrow, {max: 80, ph: x.kind === "custom" ? "" : "Leave empty to use the automatic one"})}
      ${fld("Headline", `banner.slides.${i}.title`, x.title, {max: 90})}${fld("Text", `banner.slides.${i}.text`, x.text, {type: "area", max: 260, rows: 2})}
      <div class="g2">${fld("Button text", `banner.slides.${i}.cta`, x.cta, {max: 40})}${fld("Button link", `banner.slides.${i}.href`, x.href, {ph: "#/feed or https://…"})}</div>
      <details class="bgd"${x._open ? " open" : ""}><summary>Background, pictures and colours</summary>
      ${fld("Background picture (fills the whole banner)", `banner.slides.${i}.img`, x.img, {type: "img"})}
      ${x.img ? `<p class="note">Crop: choose which part of the picture stays in view, and zoom in.</p><div class="g3">${fld("Left ↔ right", `banner.slides.${i}.posX`, x.posX ?? 50, {type: "range", min: 0, max: 100, step: 1, u: "%", show: v => v + "%"})}${fld("Top ↔ bottom", `banner.slides.${i}.posY`, x.posY ?? 50, {type: "range", min: 0, max: 100, step: 1, u: "%", show: v => v + "%"})}${fld("Zoom", `banner.slides.${i}.zoom`, x.zoom ?? 1, {type: "range", min: 1, max: 3, step: .05, u: "×", show: v => v + "×"})}</div>
        ${fld("Darken the picture behind the text", `banner.slides.${i}.dim`, x.dim ?? 40, {type: "range", min: 0, max: 90, step: 5, u: "%", show: v => v + "%"})}` : ""}
      <div class="g2">${fld("Background", `banner.slides.${i}.bg`, x.bg || "theme", {type: "select", opts: [["theme", "A preset"], ["gradient", "My own gradient"], ["solid", "One colour"]]})}${(x.bg || "theme") === "theme" ? fld("Preset", `banner.slides.${i}.theme`, x.theme || "wine", {type: "select", opts: Object.entries(THEMES)}) : "<span></span>"}</div>
      ${x.bg === "gradient" ? `<div class="g3">${fld("From", `banner.slides.${i}.g1`, x.g1 || "#7A0035", {type: "color"})}${fld("Middle", `banner.slides.${i}.g2`, x.g2 || "#8A2042", {type: "color"})}${fld("To", `banner.slides.${i}.g3`, x.g3 || "#4E1F8A", {type: "color"})}</div>${fld("Direction", `banner.slides.${i}.angle`, x.angle ?? 120, {type: "range", min: 0, max: 360, step: 15, u: "°", show: v => v + "°"})}` : ""}
      ${x.bg === "solid" ? fld("Colour", `banner.slides.${i}.solid`, x.solid || "#8A2042", {type: "color"}) : ""}
      <div class="g2">${fld("Text colour", `banner.slides.${i}.ink`, x.ink || "", {type: "select", opts: [["", "Light"], ["dark", "Dark"]]})}${fld("Text position", `banner.slides.${i}.align`, x.align || "left", {type: "select", opts: [["left", "Left"], ["center", "Centre"], ["right", "Right"]]})}</div>
      ${fld("Side picture (the card next to the text)", `banner.slides.${i}.side`, x.side, {type: "img"})}${fld("Hide the side picture", `banner.slides.${i}.hideSide`, x.hideSide, {type: "check"})}</details></fieldset>`).join("")}
    <button type="button" class="btn ghost sm" data-sl="add"${d.banner.slides.length >= 12 ? " disabled" : ""}>+ Add a banner</button>`;
  if (t === "home") return `<p class="note">Everything on the home page, top to bottom. You can also drag sections on the page itself.</p>
    ${d.sections.map((x, i) => { const custom = !SECTIONS[x.id], nm = SECTIONS[x.id] || CUSTOM_TYPES[x.type];
      return `<fieldset class="slide-ed${x.on ? "" : " off"}${S.edFocus === x.id ? " focus" : ""}" id="sec-${esc(x.id)}"><legend>${esc(nm)}${x.on ? "" : " (hidden)"}</legend>
      <div class="row ed-mini"><button type="button" data-se="up" data-i="${i}"${i ? "" : " disabled"} aria-label="Move up">↑</button><button type="button" data-se="down" data-i="${i}"${i < d.sections.length - 1 ? "" : " disabled"} aria-label="Move down">↓</button><button type="button" data-se="toggle" data-i="${i}">${x.on ? "Hide" : "Show"}</button>${custom ? `<button type="button" data-se="del" data-i="${i}">Delete</button>` : ""}</div>
      <div class="g2">${fld("Size", `sections.${i}.size`, x.size || "m", {type: "select", opts: [["s", "Small"], ["m", "Medium"], ["l", "Large"]]})}${x.id === "hero" || x.id === "live" ? "<span></span>" : fld(x.id === "relnot" ? "Titles (Releases|Notices)" : "Title", `sections.${i}.title`, x.title ?? (TITLES[x.id] || ""), {max: 70})}</div>
      ${x.type === "text" ? fld("Text (Discord formatting works: **bold**, *italic*, links)", `sections.${i}.body`, x.body, {type: "area", max: 2000, rows: 5}) + `<div class="g2">${fld("Button text", `sections.${i}.cta`, x.cta)}${fld("Button link", `sections.${i}.href`, x.href)}</div>` : ""}
      ${x.type === "image" ? fld("Picture", `sections.${i}.img`, x.img, {type: "img"}) + fld("Caption", `sections.${i}.body`, x.body, {max: 160}) + fld("Link when clicked", `sections.${i}.href`, x.href) : ""}
      ${x.type === "links" ? (x.items || []).map((it, k) => `<div class="g2">${fld(`Button ${k + 1}`, `sections.${i}.items.${k}.label`, it.label, {max: 40})}${fld("Link", `sections.${i}.items.${k}.href`, it.href)}</div>`).join("") + `<button type="button" class="lnk" data-se="addlink" data-i="${i}">+ Add a button</button>` : ""}
      ${x.type === "picks" ? pickList(`sections.${i}.items`, x.items || []) : ""}</fieldset>`; }).join("")}
    <fieldset class="slide-ed" id="addsec"><legend>Add a section</legend><div class="row">${Object.entries(CUSTOM_TYPES).map(([k, v]) => `<button type="button" class="btn ghost sm" data-se="add" data-t="${k}">${v}</button>`).join("")}</div></fieldset>`;
  if (t === "featured") return `<p class="note">The Featured row on Home. Use “Feature on Home” on any post, artist or community page, or add them here.</p>${pickList("featured", d.featured)}`;
  if (t === "look") return `<h3 class="dh">Colours</h3><div class="g3">${fld("Main", "look.accent", d.look.accent, {type: "color"})}${fld("Second", "look.accent2", d.look.accent2, {type: "color"})}${fld("Third", "look.accent3", d.look.accent3, {type: "color"})}</div>
    <h3 class="dh">Light mode</h3><div class="g3">${fld("Background", "look.light.bg", d.look.light.bg, {type: "color"})}${fld("Cards", "look.light.card", d.look.light.card, {type: "color"})}${fld("Text", "look.light.ink", d.look.light.ink, {type: "color"})}</div>
    <h3 class="dh">Dark mode</h3><div class="g3">${fld("Background", "look.dark.bg", d.look.dark.bg, {type: "color"})}${fld("Cards", "look.dark.card", d.look.dark.card, {type: "color"})}${fld("Text", "look.dark.ink", d.look.dark.ink, {type: "color"})}</div>
    <h3 class="dh">Fonts</h3><div class="g2">${fld("Headings", "look.headFont", d.look.headFont, {type: "select", opts: [...FONTS.serif, ...FONTS.sans].map(f => [f, f])})}${fld("Everything else", "look.bodyFont", d.look.bodyFont, {type: "select", opts: [...FONTS.sans, ...FONTS.serif].map(f => [f, f])})}</div>
    <h3 class="dh">Shape and size</h3>${fld("Corner roundness", "look.radius", d.look.radius, {type: "range", min: 0, max: 32, step: 2, show: v => v + "px"})}${fld("Overall size", "look.scale", d.look.scale, {type: "range", min: .85, max: 1.2, step: .05, show: v => Math.round(v * 100) + "%"})}
    <p class="note">Members can still pick their own colour, light or dark mode and text size in their settings.</p>`;
  if (t === "brand") return `<h3 class="dh">Logo</h3><div class="g2">${fld("Name", "brand.name", d.brand.name, {max: 24})}${fld("Small text after it", "brand.by", d.brand.by, {max: 30})}</div>
    ${fld("Mark", "brand.mark", d.brand.mark, {type: "select", opts: [["swatches", "Colour swatches"], ["prism", "Prism H"], ["none", "None"]]})}
    <h3 class="dh">Menu</h3><p class="note">Rename, reorder or hide the menu links.</p>
    ${d.nav.map((n, i) => `<div class="navrow"><div class="row ed-mini"><button type="button" data-nv="up" data-i="${i}"${i ? "" : " disabled"} aria-label="Move up">↑</button><button type="button" data-nv="down" data-i="${i}"${i < d.nav.length - 1 ? "" : " disabled"} aria-label="Move down">↓</button></div>${fld(NAV.find(x => x[0] === n.id)[1], `nav.${i}.label`, n.label, {max: 20})}${n.id === "home" ? "" : fld("Show", `nav.${i}.on`, n.on, {type: "check"})}</div>`).join("")}
    <h3 class="dh">Footer</h3>${fld("Footer text", "brand.footer", d.brand.footer, {max: 200})}`;
  const TIER_OPTS = [["flop", "Flop"], ["mediocre", "Mediocre"], ["solid", "Solid"], ["popular", "Popular"], ["viral", "Viral"]];
  if (t === "eng") return `<p class="note">Gives new posts made-up likes, comments, views and reposts, plus a few comments from invented fans. The numbers climb over the first hours like a real post. Staff can change any post's numbers from the post itself.</p>
    ${fld("Add numbers to new posts automatically", "eng.auto", d.eng.auto, {type: "check"})}
    ${fld("Give profiles made-up followers and following", "eng.follow", d.eng.follow, {type: "check"})}
    <p class="note">Profiles use the same levels: artists get the artist level, fan accounts the fan level. Staff can change any profile's numbers on the profile itself.</p>
    <div class="g2">${fld("Artist posts", "eng.artist", d.eng.artist, {type: "select", opts: TIER_OPTS})}${fld("VIVID, owner and staff posts", "eng.official", d.eng.official, {type: "select", opts: TIER_OPTS})}</div>
    ${fld("Fan account posts", "eng.fan", d.eng.fan, {type: "select", opts: [["", "Mostly flop, sometimes mediocre"], ...TIER_OPTS]})}
    <p class="note">Artists with more fans get bigger numbers at the same level. Save first, then:</p>
    <div class="row"><button type="button" class="btn ghost sm" data-engall="fillall">Add numbers to every post that has none</button><button type="button" class="btn ghost sm" data-engall="clearall">Remove all made-up numbers</button></div>`;
  if (t === "bar") return `<p class="note">A strip at the very top of Home.</p>${fld("Show the bar", "bar.on", d.bar.on, {type: "check"})}${fld("Text", "bar.text", d.bar.text, {ph: "Wysteria's debut teaser drops Friday"})}${fld("Link (optional)", "bar.link", d.bar.link, {ph: "#/releases or https://…"})}`;
  return "";
}
function pickList(path, items) {
  return `${items.map((f, k) => `<fieldset class="slide-ed"><legend>Item ${k + 1}</legend><div class="row ed-mini"><button type="button" data-pk="up" data-path="${path}" data-i="${k}"${k ? "" : " disabled"} aria-label="Move up">↑</button><button type="button" data-pk="down" data-path="${path}" data-i="${k}"${k < items.length - 1 ? "" : " disabled"} aria-label="Move down">↓</button><button type="button" data-pk="del" data-path="${path}" data-i="${k}">Remove</button></div>
    <div class="g2">${fld("What", `${path}.${k}.kind`, f.kind, {type: "select", opts: [["artist", "An artist or staff member"], ["space", "A community"], ["post", "A post"], ["link", "A link"]]})}${["artist", "space"].includes(f.kind) ? fld("Which one", `${path}.${k}.ref`, f.ref, {type: "select", opts: [["", "Pick…"], ...pickOpts(f.kind)]}) : f.kind === "post" ? fld("Post link or ID", `${path}.${k}.ref`, f.ref) : fld("Link", `${path}.${k}.href`, f.href)}</div>
    ${fld("Title (optional)", `${path}.${k}.title`, f.title, {max: 70})}${fld("Picture (optional)", `${path}.${k}.img`, f.img, {type: "img"})}</fieldset>`).join("")}
    <button type="button" class="btn ghost sm" data-pk="add" data-path="${path}">+ Add an item</button>`;
}
function openEditor(focus) {
  $(".drawer")?.remove();
  const d = S.draft, el = document.createElement("div");
  el.className = "drawer"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Site editor");
  const paint = () => {
    const keep = el.querySelector(".drawer-body")?.scrollTop || 0;
    $$(".slide-ed .bgd", el).forEach((dt, i) => { if (S.draft.banner.slides[i]) S.draft.banner.slides[i]._open = dt.open; });
    el.innerHTML = `<div class="drawer-in"><div class="drawer-hd"><h2 class="h">Site editor</h2><div class="row"><button type="button" class="btn ghost sm" id="dx">Close</button><button type="button" class="btn sm" id="dsave">Save for everyone</button></div></div>
      <div class="edtabs" role="tablist">${ED_TABS.map(([k, v]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${S.edTab === k}">${v}</button>`).join("")}</div>
      <div class="drawer-body">${edTabHtml(S.edTab, d)}</div></div>`;
    el.querySelector(".drawer-body").scrollTop = keep;
    requestAnimationFrame(() => prevs());
  };
  // previews: Web is a 1920px-wide screen with dashed outlines of what laptops and phones see; Mobile is the phone layout
  const BH = {s: 240, m: 360, l: 480, xl: 720}, imgSize = {};
  const region = (x, iw, ih, W, H, Wd, Hd) => {           // the part of the picture a W×H banner shows, drawn on the Wd×Hd preview
    const px = (+x.posX >= 0 ? +x.posX : 50) / 100, py = (+x.posY >= 0 ? +x.posY : 50) / 100, z = Math.max(1, Math.min(3, +x.zoom || 1));
    const vis = (W, H) => { const sc = Math.max(W / iw, H / ih), ox = (W - iw * sc) * px, oy = (H - ih * sc) * py, Ox = px * W, Oy = py * H;
      return {sc, ox, oy, Ox, Oy, x0: (Ox - Ox / z - ox) / sc, x1: (Ox + (W - Ox) / z - ox) / sc, y0: (Oy - Oy / z - oy) / sc, y1: (Oy + (H - Oy) / z - oy) / sc}; };
    const a = vis(W, H), b = vis(Wd, Hd), to = (u, v) => [b.Ox + z * (u * b.sc + b.ox - b.Ox), b.Oy + z * (v * b.sc + b.oy - b.Oy)];
    const [l, t] = to(a.x0, a.y0), [r, bt] = to(a.x1, a.y1);
    return {l: Math.max(0, l), t: Math.max(0, t), w: Math.min(Wd, r) - Math.max(0, l), h: Math.min(Hd, bt) - Math.max(0, t)};
  };
  const prevs = () => $$(".bn-prev", el).forEach(box => { const i = +box.dataset.pv, x = d.banner.slides[i]; if (!x) return;
    const mob = box.classList.contains("mob"), PW = mob ? 390 : 1920, Hd = mob ? 300 : BH[d.banner.height] || 360;
    box.innerHTML = `<div class="bn-prev-in${mob ? " bn-mob" : ""}" style="width:${PW}px;--bh:${Hd}px">${bannerHtml({banner: {...d.banner, slides: [{...x, on: true}]}}) || ""}${mob ? "" : `<div class="pv-box" data-b="laptop"><span>Laptop</span></div><div class="pv-box" data-b="phone"><span>Phone</span></div>`}</div>`;
    const k = box.clientWidth / PW, inn = box.firstElementChild; inn.style.transform = `scale(${k})`; box.style.height = Math.round(Hd * k) + "px";
    if (mob) return;
    const place = (name, rc) => { const b = inn.querySelector(`[data-b="${name}"]`); Object.assign(b.style, {left: rc.l + "px", top: rc.t + "px", width: rc.w + "px", height: rc.h + "px"}); b.querySelector("span").style.fontSize = Math.round(13 / k) + "px"; b.style.borderWidth = Math.max(2, 1.6 / k) + "px"; };
    const centred = w => ({l: (PW - w) / 2, t: 0, w, h: Hd});
    const draw = (iw, ih) => { place("laptop", iw ? region(x, iw, ih, 1366, Hd, PW, Hd) : centred(1366)); place("phone", iw ? region(x, iw, ih, 390, 300, PW, Hd) : centred(390)); };
    if (!x.img) return draw(0, 0);
    if (imgSize[x.img]) return draw(...imgSize[x.img]);
    draw(0, 0); const im = new Image(); im.onload = () => { imgSize[x.img] = [im.naturalWidth, im.naturalHeight]; if (box.isConnected) draw(im.naturalWidth, im.naturalHeight); }; im.src = x.img; });
  const refresh = () => { clearTimeout(openEditor.t); openEditor.t = setTimeout(() => {      // redraw the page behind without disturbing typing
    const body = el.querySelector(".drawer-body"), top = body ? body.scrollTop : 0, f = document.activeElement, inEl = f && el.contains(f);
    const s0 = inEl && "selectionStart" in f ? [f.selectionStart, f.selectionEnd] : null, path = inEl ? f.dataset.path : null;
    renderHome();
    if (!el.isConnected) document.body.appendChild(el);
    const b2 = el.querySelector(".drawer-body"); if (b2) b2.scrollTop = top;
    if (inEl && document.activeElement !== f) { const g = f.isConnected ? f : path && el.querySelector(`[data-path="${CSS.escape(path)}"]`);
      if (g) { g.focus({preventScroll: true}); try { s0 && g.setSelectionRange(s0[0], s0[1]); } catch {} } }
  }, 350); };
  paint(); document.body.appendChild(el);
  if (focus === "add") el.querySelector("#addsec")?.scrollIntoView();
  else if (S.edFocus) { el.querySelector("#sec-" + CSS.escape(S.edFocus))?.scrollIntoView(); S.edFocus = null; }
  const num = p => ["banner.interval", "look.radius", "look.scale"].includes(p);
  el.addEventListener("input", e => {
    const t = e.target, p = t.dataset.path; if (!p) return;
    let v = t.type === "checkbox" ? t.checked : t.value;
    if (num(p) || t.type === "range") v = +v;
    if (/\.ref$/.test(p) && typeof v === "string") v = v.replace(/^.*#\/p\//, "").trim();
    setP(d, p, v);
    if (t.type === "range") t.previousElementSibling && (t.previousElementSibling.textContent = p === "look.scale" ? Math.round(v * 100) + "%" : p === "banner.interval" ? v + "s" : v + (t.dataset.u ?? "px"));
    if (t.type === "color") t.nextElementSibling.textContent = v;
    if (/\.(kind|bg)$/.test(p)) { paint(); }
    else if (/^banner\./.test(p)) { clearTimeout(openEditor.pv); openEditor.pv = setTimeout(prevs, 120); }
    refresh();
  });
  el.addEventListener("change", async e => {
    const t = e.target;
    if (/\.img$/.test(t.dataset.path || "")) { paint(); refresh(); }
    if (t.dataset.up) { try { const url = await uploadPic(t.files[0]); if (url) { setP(d, t.dataset.up, url); paint(); refresh(); } } catch (err) { toast(err.message); } }
  });
  el.addEventListener("click", e => {
    if (e.target === el || e.target.id === "dx") { el.remove(); renderHome(); return; }
    if (e.target.id === "dsave") return saveSite(e);
    const tb = e.target.closest("[data-tab]"); if (tb) { S.edTab = tb.dataset.tab; paint(); return; }
    const pm = e.target.closest("[data-pvm]"); if (pm) { S.pvMode = pm.dataset.pvm; $$("[data-pvm]", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.pvm === S.pvMode)); $$(".bn-prev", el).forEach(b => b.classList.toggle("mob", S.pvMode === "mobile")); prevs(); return; }
    const ea = e.target.closest("[data-engall]"); if (ea) { if (ea.dataset.engall === "clearall" && !confirm("Remove the made-up numbers and comments from every post?")) return;
      ea.disabled = true; api("/eng", {method: "POST", body: JSON.stringify({action: ea.dataset.engall})}).then(r => toast(`Done: ${r.n} posts.`)).catch(err => toast(err.message)).finally(() => ea.disabled = false); return; }
    const cl = e.target.closest("[data-clear]"); if (cl) { setP(d, cl.dataset.clear, ""); paint(); refresh(); return; }
    const mv = (arr, i, dir) => { const j = i + dir; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
    const sl = e.target.closest("[data-sl]"); if (sl) { const A = d.banner.slides, i = +sl.dataset.i, a = sl.dataset.sl;
      if (a === "add") A.push({id: uid(), kind: "custom", on: true, eyebrow: "", title: "New banner", text: "", cta: "", href: "", img: "", theme: "wine", align: "left"});
      if (a === "up") mv(A, i, -1); if (a === "down") mv(A, i, 1); if (a === "toggle") A[i].on = A[i].on === false; if (a === "del" && confirm("Delete this banner?")) A.splice(i, 1);
      paint(); refresh(); return; }
    const se = e.target.closest("[data-se]"); if (se) { const A = d.sections, i = +se.dataset.i, a = se.dataset.se;
      if (a === "add") { const t = se.dataset.t, x = {id: "c_" + uid(), type: t, on: true, size: "m", title: t === "text" ? "A note from VIVID" : t === "picks" ? "Picks" : "", body: "", items: t === "links" ? [{label: "Join the Discord", href: S.D.discord || ""}] : []}; A.push(x); S.edFocus = x.id; }
      if (a === "up") mv(A, i, -1); if (a === "down") mv(A, i, 1); if (a === "toggle") A[i].on = !A[i].on; if (a === "del" && confirm("Delete this section?")) A.splice(i, 1);
      if (a === "addlink") (A[i].items ||= []).push({label: "", href: ""});
      paint(); if (S.edFocus) { el.querySelector("#sec-" + CSS.escape(S.edFocus))?.scrollIntoView(); S.edFocus = null; } refresh(); return; }
    const pk = e.target.closest("[data-pk]"); if (pk) { const A = getP(d, pk.dataset.path), i = +pk.dataset.i, a = pk.dataset.pk;
      if (a === "add") A.push({kind: "artist", ref: "", title: "", img: ""}); if (a === "up") mv(A, i, -1); if (a === "down") mv(A, i, 1); if (a === "del") A.splice(i, 1);
      paint(); refresh(); return; }
    const nv = e.target.closest("[data-nv]"); if (nv) { mv(d.nav, +nv.dataset.i, nv.dataset.nv === "up" ? -1 : 1); paint(); refresh(); return; }
  });
  el.addEventListener("keydown", e => { if (e.key === "Escape") { el.remove(); renderHome(); } });
  $("#dx", el)?.focus();
}
// "Feature on Home" / "Put in the banner" buttons on posts, artists and communities (staff)
function staffPinBtns(kind, ref) {
  if (!(S.me && S.me.staff)) return "";
  return `<span class="pinbtns"><button type="button" class="btn ghost sm" data-pin="feat" data-kind="${kind}" data-ref="${esc(ref)}">Feature on Home</button><button type="button" class="btn ghost sm" data-pin="banner" data-kind="${kind}" data-ref="${esc(ref)}">Put in the banner</button></span>`;
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-pin]"); if (!b) return;
  const c = siteCfg(), item = {kind: b.dataset.kind, ref: b.dataset.ref};
  if (b.dataset.pin === "feat") { if (c.featured.some(f => f.kind === item.kind && f.ref === item.ref)) return toast("That's already featured on Home."); c.featured.unshift(item); }
  else c.banner.slides.unshift({id: uid(), ...item, on: true, theme: "wine", align: "left"});
  b.disabled = true;
  try { await api("/site", {method: "POST", body: JSON.stringify({site: c})}); S.site = c; toast(b.dataset.pin === "feat" ? "Featured on Home." : "Added as the first banner on Home."); }
  catch (err) { toast(err.message); } b.disabled = false;
});

// ---------------------------------------------------------------- personal settings
function pgSettings() {
  const p = prefs(), opt = (k, v, label) => `<label class="opt"><input type="radio" name="${k}" value="${v}"${p[k] === v ? " checked" : ""}><span>${label}</span></label>`;
  app.innerHTML = `<form class="panel settings" id="sf" style="max-width:680px;margin:0 auto" onsubmit="return false"><h1 class="h big">Settings</h1><p class="sub" style="margin:4px 0 0">Saved on this device.</p>
    <h2 class="dh">Appearance</h2>
    <fieldset><legend>Theme</legend><div class="opts">${opt("theme", "light", "Light")}${opt("theme", "dark", "Dark")}${opt("theme", "auto", "Match my device")}</div></fieldset>
    <fieldset><legend>Colour</legend><div class="row">${[["", "Site colour (default)"], ["#D4416E", "Rose"], ["#5B0679", "Purple"], ["#4E1F8A", "Indigo"], ["#7A0035", "Deep wine"]].map(([c, n]) => `<label class="opt sw-opt"><input type="radio" name="accent" value="${c}"${p.accent === c ? " checked" : ""}><span><i style="background:${c || "#8A2042"}"></i>${n}</span></label>`).join("")}</div></fieldset>
    <fieldset><legend>Corners</legend><div class="opts">${opt("corners", "", "Site default")}${opt("corners", "square", "Square")}${opt("corners", "soft", "Slightly rounded")}${opt("corners", "round", "Rounded")}</div></fieldset>
    <fieldset><legend>Text size</legend><div class="opts">${opt("size", "s", "Small")}${opt("size", "m", "Normal")}${opt("size", "l", "Large")}${opt("size", "xl", "Extra large")}</div></fieldset>
    <fieldset><legend>Spacing</legend><div class="opts">${opt("density", "comfy", "Comfortable")}${opt("density", "compact", "Compact")}</div></fieldset>
    <fieldset><legend>Motion</legend><div class="opts">${opt("motion", "full", "Animations on")}${opt("motion", "reduce", "Keep things still")}</div></fieldset>
    <h2 class="dh">Feed</h2>
    <fieldset><legend>Open the feed on</legend><div class="opts">${opt("feedTab", "artist", "Artists")}${opt("feedTab", "fan", "Fans")}${opt("feedTab", "media", "Media")}${opt("feedTab", "notice", "Notices")}</div></fieldset>
    <label class="chk"><input type="checkbox" name="fans"${p.fans ? " checked" : ""}> Show the Fans tab</label>
    <div class="row" style="margin-top:22px;justify-content:space-between"><button type="button" class="btn ghost" id="sreset">Back to defaults</button>${S.me ? `<a class="btn ghost" href="#/me">Your profile</a>` : `<a class="btn" href="#/signin">Sign in with Discord</a>`}</div>
    ${S.me && S.me.staff ? `<div class="staffbox"><b>Staff</b><p>Change the site for everyone: banners, home sections, featured picks, colours, fonts, logo text, menu, footer and the announcement bar.</p><a class="btn" href="#/" id="edlink">Edit the site</a></div>` : ""}</form>`;
  $("#sf").onchange = () => { const f = new FormData($("#sf")), n = prefs(); for (const k of ["theme", "accent", "corners", "size", "density", "motion", "feedTab"]) n[k] = f.get(k) ?? n[k]; n.fans = !!f.get("fans"); savePrefs(n); S.feedTab = n.feedTab; toast("Saved."); };
  $("#sreset").onclick = () => { savePrefs({...PREF_DEFAULT}); pgSettings(); toast("Back to defaults."); };
  $("#edlink") && ($("#edlink").onclick = () => { S.editAfter = true; });
}
async function pgFeed() {
  app.innerHTML = `<h1 class="sr">Feed</h1>
    <div class="cols"><aside class="col-l">${artistsCol()}</aside>
      <section class="col-m">${stories()}
        <a class="panel compose" href="#/write">${S.me ? av(S.me.user.name, S.me.user.avatar) : av("You", "")}<span class="fake">Post to an artist's community, or post as your OC</span></a>
        <div class="tabs" role="tablist"><button class="tab" data-t="artist" role="tab">Artists</button>${prefs().fans ? `<button class="tab" data-t="fan" role="tab">Fans</button>` : ""}<button class="tab" data-t="media" role="tab">Media</button><button class="tab" data-t="notice" role="tab">Notices</button></div>
        <div id="feed" style="display:flex;flex-direction:column;gap:14px"></div></section>
      <aside class="col-r" id="side"></aside></div>`;
  const go = t => { S.feedTab = t; $$(".tab").forEach(b => { b.classList.toggle("on", b.dataset.t === t); b.setAttribute("aria-selected", b.dataset.t === t); });
    const q = t === "notice" ? {section: "notice"} : t === "media" ? {section: "release"} : {section: "weverse", kind: t};
    feedInto($("#feed"), q, t === "fan" ? "<b>No fan posts yet</b>Be the first to write to an artist." : "<b>Nothing here yet</b>Posts from the VIVID Discord will show up here."); };
  $$(".tab").forEach(b => b.onclick = () => go(b.dataset.t)); const ft = S.feedTab || prefs().feedTab; go(ft === "fan" && !prefs().fans ? "artist" : ft);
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
      <div class="acts">${sp.map(s => `<a class="btn silver" href="#/s/${esc(s.id)}">${esc(spaceName(s))} community</a>`).join("")}${S.me && S.me.artists.includes(a.slug) ? `<a class="btn line" href="#/write?as=${esc(a.slug)}">Post as ${esc(a.name)}</a>` : ""}${staffPinBtns("artist", a.slug)}</div></div></div></section>
    <div class="cols"><aside class="col-l"><div class="panel"><h2 class="h">Profile</h2><dl class="facts">
      ${[["Real name", a.real_name], ["Birthday", a.birthday], ["Faceclaim", a.faceclaim], ["Position", a.position], ["Fandom", a.fandom]].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
      ${a.notes ? `<p class="sub" style="margin:14px 0 0;font-size:14px">${md(a.notes)}</p>` : ""}</div></aside>
      <section class="col-m"><h2 class="h">Posts</h2><div id="feed" style="display:flex;flex-direction:column;gap:14px"></div></section></div>`;
  api(`/account?id=${encodeURIComponent("a:" + a.slug)}&as=${encodeURIComponent(activeAs())}`).then(({account: r}) => {
    const box = document.createElement("div"); box.className = "folbox";
    box.innerHTML = `<b>${fmtN(r.followers)}</b> followers · <a href="#/u/${encodeURIComponent(r.id)}" class="btn sm line">Social profile @${esc(r.handle)}</a>`;
    $(".ahero .acts")?.before(box);
  }).catch(() => {});
  feedInto($("#feed"), {artist: a.slug}, `<b>No posts yet</b>${esc(a.name)} hasn't posted on HUE.`);
}
function pgSpace(id) {
  const s = space(id);
  if (!s) { app.innerHTML = `<div class="panel empty"><b>Community not found</b><a href="#/artists">See all communities</a></div>`; return; }
  app.innerHTML = `<section class="ahero"><div class="ahero-in">${s.image ? `<img class="pic" src="${esc(s.image)}" alt="">` : `<div class="pic">${esc(initials(spaceName(s)))}</div>`}
      <div style="flex:1 1 280px;min-width:0"><div class="eyebrow">VIVID Entertainment · ${s.kind === "solo" ? "Soloist" : "Group"}</div><h1>${esc(spaceName(s))}</h1>
      <div class="acts"><a class="btn silver" href="#/write?space=${esc(s.id)}">Write a post</a>${s.url ? `<a class="btn line" href="${esc(s.url)}" target="_blank" rel="noopener">Open in Discord</a>` : ""}${staffPinBtns("space", s.id)}</div></div></div></section>
    <div class="col-m" style="max-width:760px;margin:0 auto"><div class="tabs"><button class="tab" data-t="artist">Artist</button><button class="tab" data-t="fan">Fans</button></div><div id="feed" style="display:flex;flex-direction:column;gap:14px"></div></div>`;
  const go = t => { $$(".tab").forEach(b => b.classList.toggle("on", b.dataset.t === t)); feedInto($("#feed"), {space: s.id, kind: t}, t === "fan" ? "<b>No fan posts yet</b>Write the first one." : "<b>No artist posts yet</b>Posts from this Weverse thread on Discord will appear here."); };
  $$(".tab").forEach(b => b.onclick = () => go(b.dataset.t)); go("artist");
}
function pgSocial(q) {
  const plats = (S.D.spaces || []).filter(s => s.section === "sns"), cur = q.get("on") || "";
  app.innerHTML = `<div class="cols"><section class="col-m"><h1 class="h big">Social</h1>
      <div class="tabs"><a class="tab${cur ? "" : " on"}" href="#/social">All</a>${plats.map(s => `<a class="tab pl-${esc(s.platform)}${cur === s.platform ? " on" : ""}" href="#/social?on=${esc(s.platform)}">${esc(PLAT[s.platform])}</a>`).join("")}<a class="tab" href="#/messages">Messages</a><a class="tab" href="#/accounts">Accounts</a></div>
      ${S.me ? `<div class="using">Using <label class="sr" for="actsel">Active account</label><select class="inp" id="actsel">${[["", S.me.user.name + " (you)"], ...S.me.artists.map(x => [x, (artist(x) || {name: x}).name]), ...(S.me.fans || []).map(f => [f.id, f.name])].map(([v, t]) => `<option value="${esc(v)}"${v === activeAs() ? " selected" : ""}>${esc(t)}</option>`).join("")}</select><a href="#/accounts">Manage</a></div>` : ""}
      <a class="panel compose" href="#/write${cur ? "?space=" + esc((plats.find(s => s.platform === cur) || {}).id || "") : ""}">${S.me ? av(S.me.user.name, S.me.user.avatar) : av("You", "")}<span class="fake">Post${cur ? " on " + esc(PLAT[cur]) : ""} as your OC or a fan account</span></a>
      <div id="feed" style="display:flex;flex-direction:column;gap:14px"></div></section>
    <aside class="col-r"><div class="panel"><h2 class="h">Trending</h2><div id="trend" class="upc"><span class="sub">Loading…</span></div></div><div class="panel"><h2 class="h">Hashtags</h2><div id="tags" class="clinks" style="margin-top:10px"></div></div></aside></div>`;
  $("#actsel") && ($("#actsel").onchange = e => { localStorage.setItem("hue-acct", e.target.value); toast("Now using " + asLabel(e.target.value) + "."); });
  if (!plats.length) { $("#feed").innerHTML = `<div class="panel empty"><b>Social isn't connected yet</b>It appears once Kairo finds the Instagram, Twitter, TikTok and YouTube channels.</div>`; return; }
  const sp = plats.find(s => s.platform === cur);
  feedInto($("#feed"), sp ? {space: sp.id} : {section: "sns"}, "<b>Nothing posted yet</b>Be the first.");
  api("/trending").then(r => {
    $("#trend").innerHTML = r.posts.length ? r.posts.map(p => `<a href="#/p/${esc(p.id)}"><i${p.media[0] ? ` style="background-image:url('${esc(p.media[0])}')"` : ""}></i><span><b>${esc(firstLine(p).slice(0, 50) || "Post")}</b><small>${esc(p.author)} · ♡ ${p.likes}</small></span></a>`).join("") : `<span class="sub">Nothing trending yet.</span>`;
    $("#tags").innerHTML = r.tags.length ? r.tags.map(t => `<span class="chip">${esc(t.tag)} · ${t.n}</span>`).join("") : `<span class="sub">No hashtags yet.</span>`;
  }).catch(() => {});
}
async function pgUser(id, q) {
  let r; try { r = (await api(`/account?id=${encodeURIComponent(id)}&as=${encodeURIComponent(activeAs())}`)).account; } catch (e) { app.innerHTML = `<div class="panel empty"><b>Account not found</b>${esc(e.message)}</div>`; return; }
  const plats = (S.D.spaces || []).filter(s => s.section === "sns"), cur = q.get("on") || "";
  app.innerHTML = `<div class="col-m prof" style="max-width:760px"><div class="panel prof-card"><div class="prof-ban"${r.banner ? ` style="background-image:url('${esc(r.banner)}')"` : ""}></div>
      <div class="prof-top">${av(r.name, r.avatar, "prof-av")}<div class="row">${r.kind === "oc" && S.me ? `<a class="btn ghost sm" href="#/messages?to=${encodeURIComponent(r.slug)}">Message</a>` : ""}${r.mine ? `<a class="btn ghost sm" href="#/accounts?edit=${encodeURIComponent(r.id)}">Edit profile</a>` : `<button class="btn sm${r.isFollowing ? " ghost" : ""}" id="fol" type="button">${r.isFollowing ? "Following" : "Follow"}</button>`}</div></div>
      <h1 class="prof-name">${esc(r.name)}${r.verified ? ` ${VBADGE}` : ""}</h1><div class="sub">@${esc(r.handle)}${r.kind === "oc" ? "" : " · fan account"}</div>
      ${r.bio ? `<p class="prof-bio">${md(r.bio)}</p>` : ""}${r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener" class="prof-link">${esc(r.link.replace(/^https?:\/\//, ""))}</a>` : ""}
      <div class="prof-stats"><span><b>${fmtN(r.posts)}</b> posts</span><span><b id="folc">${fmtN(r.followers)}</b> followers</span><span><b>${fmtN(r.following)}</b> following</span></div></div>
    <div class="tabs"><a class="tab${cur ? "" : " on"}" href="#/u/${encodeURIComponent(id)}">All</a>${plats.map(s => `<a class="tab${cur === s.platform ? " on" : ""}" href="#/u/${encodeURIComponent(id)}?on=${esc(s.platform)}">${esc(PLAT[s.platform])}</a>`).join("")}</div>
    ${r.fol ? `<section class="panel eng-box" id="folb"></section>` : ""}
    <div id="feed" style="display:flex;flex-direction:column;gap:14px"></div></div>`;
  if (r.fol) folPanel(r);
  const sp = plats.find(s => s.platform === cur);
  feedInto($("#feed"), sp ? {acct: id, space: sp.id} : {acct: id}, `<b>No posts yet</b>${esc(r.name)} hasn't posted${cur ? " on " + esc(PLAT[cur]) : ""}.`);
  $("#fol") && ($("#fol").onclick = async e => { if (!S.me) return toast("Sign in with Discord to follow.");
    try { const x = await api("/follow", {method: "POST", body: JSON.stringify({target: id, as: activeAs()})}); e.target.textContent = x.isFollowing ? "Following" : "Follow"; e.target.classList.toggle("ghost", x.isFollowing); $("#folc").textContent = fmtN(x.followers); toast(x.isFollowing ? `${asLabel(activeAs())} now follows ${r.name}.` : "Unfollowed."); }
    catch (err) { toast(err.message); } });
}
// crop a picture before uploading: drag to move, slider to zoom. -> Blob (or null if cancelled)
function cropPic(file, ratio, outW) {
  return new Promise(res => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onerror = () => { URL.revokeObjectURL(url); toast("That picture couldn't be opened."); res(null); };
    img.onload = () => {
      const W = Math.min(520, innerWidth - 48), H = Math.round(W / ratio), s0 = Math.max(W / img.width, H / img.height);
      let z = 1, ox = (W - img.width * s0) / 2, oy = (H - img.height * s0) / 2;
      const el = document.createElement("div"); el.className = "drawer crop"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Crop picture");
      el.innerHTML = `<div class="crop-in"><h2 class="h">Crop</h2><p class="note">Drag the picture to move it. Use the slider to zoom.</p>
        <div class="crop-box${ratio === 1 ? " round" : ""}" style="width:${W}px;height:${H}px"><img src="${url}" alt="" draggable="false"></div>
        <label>Zoom<input type="range" min="1" max="4" step="0.01" value="1" id="cz"></label>
        <div class="row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn ghost sm" id="cx">Cancel</button><button type="button" class="btn sm" id="cok">Use this picture</button></div></div>`;
      document.body.appendChild(el);
      const im = el.querySelector("img"), box = el.querySelector(".crop-box");
      const draw = () => { const s = s0 * z; ox = Math.min(0, Math.max(W - img.width * s, ox)); oy = Math.min(0, Math.max(H - img.height * s, oy));
        im.style.width = img.width * s + "px"; im.style.height = img.height * s + "px"; im.style.transform = `translate(${ox}px, ${oy}px)`; };
      draw();
      let p0 = null;
      box.onpointerdown = e => { p0 = [e.clientX - ox, e.clientY - oy]; box.setPointerCapture(e.pointerId); };
      box.onpointermove = e => { if (!p0) return; ox = e.clientX - p0[0]; oy = e.clientY - p0[1]; draw(); };
      box.onpointerup = box.onpointercancel = () => { p0 = null; };
      el.querySelector("#cz").oninput = e => { const nz = +e.target.value, k = nz / z; ox = W / 2 - (W / 2 - ox) * k; oy = H / 2 - (H / 2 - oy) * k; z = nz; draw(); };
      const done = v => { el.remove(); URL.revokeObjectURL(url); res(v); };
      el.querySelector("#cx").onclick = () => done(null);
      el.querySelector("#cok").onclick = () => { const s = s0 * z, c = document.createElement("canvas"); c.width = outW; c.height = Math.round(outW / ratio);
        c.getContext("2d").drawImage(img, -ox / s, -oy / s, W / s, H / s, 0, 0, c.width, c.height); c.toBlob(b => done(b), "image/jpeg", .9); };
    };
    img.src = url;
  });
}
async function pgAccounts(q) {
  if (!S.me) { app.innerHTML = `<div class="panel empty" style="max-width:560px"><b>Sign in to manage accounts</b><div style="margin-top:14px"><a class="btn" href="#/signin">Sign in with Discord</a></div></div>`; return; }
  const list = (await api("/accounts")).accounts, open = q.get("edit") || "";
  const form = a => `<form class="acct-form" data-id="${esc(a.id)}" data-av="${esc(a.avatarSet || "")}" data-ban="${esc(a.banner || "")}">
      <div class="prof-ban sm" ${a.banner ? `style="background-image:url('${esc(a.banner)}')"` : ""}><label class="btn ghost sm upl">Change banner<input type="file" accept="image/*" data-pic="ban" hidden></label></div>
      <div class="row" style="margin-top:10px">${av(a.name || "?", a.avatar, "prof-av sm")}<label class="btn ghost sm upl">Change picture<input type="file" accept="image/*" data-pic="av" hidden></label>${a.kind === "oc" && a.avatarSet ? `<button type="button" class="lnk" data-reset-av>Use the server picture</button>` : ""}</div>
      <div class="g2">${a.kind === "fan" ? `<label>Name<input class="inp" name="name" maxlength="40" value="${esc(a.name)}" required></label>` : ""}<label>@handle<input class="inp" name="handle" maxlength="24" value="${esc(a.handle || "")}" placeholder="letters, numbers, _ and ."></label></div>
      <label>Bio<textarea class="inp" name="bio" maxlength="300" rows="3">${esc(a.bio || "")}</textarea></label>
      <label>Link<input class="inp" name="link" value="${esc(a.link || "")}" placeholder="https://…"></label>
      ${a.kind === "fan" ? `<label class="chk"><input type="checkbox" name="auto"${a.auto !== false ? " checked" : ""}> Let this account like and comment on artists' posts automatically</label>` : ""}
      <p class="err" role="alert"></p><div class="row" style="justify-content:space-between">${a.kind === "fan" && a.id ? `<button type="button" class="lnk" data-del>Delete this account</button>` : "<span></span>"}<button class="btn sm">Save</button></div></form>`;
  const card = a => `<details class="panel acct"${open === a.id ? " open" : ""}><summary>${av(a.name, a.avatar)}<span><b>${esc(a.name)}</b><small>@${esc(a.handle)} · ${a.kind === "oc" ? "OC" : "Fan account"} · ${fmtN(a.followers)} followers</small></span><a class="btn ghost sm" href="#/u/${encodeURIComponent(a.id)}">View</a></summary>${form(a)}</details>`;
  const fans = list.filter(a => a.kind === "fan");
  app.innerHTML = `<div class="col-m" style="max-width:720px"><a href="#/social" class="sub" style="font-weight:700">‹ Social</a><h1 class="h big">Accounts</h1>
    <p class="sub" style="margin:0">Your OCs' social profiles and your fan accounts. Pick one in Social to post, comment and follow as it.</p>
    ${list.filter(a => a.kind === "oc").map(card).join("")}${fans.map(card).join("")}
    ${fans.length < 6 ? `<details class="panel acct" id="newacct"><summary><span class="av" style="background:var(--wine)">+</span><span><b>New fan account</b><small>${6 - fans.length} left</small></span></summary>${form({id: "", kind: "fan", name: "", handle: "", auto: true})}</details>` : ""}</div>`;
  app.onchange = async e => { const t = e.target; if (!t.dataset.pic) return; const f = t.closest("form");
    try { const blob = await cropPic(t.files[0], t.dataset.pic === "av" ? 1 : 3, t.dataset.pic === "av" ? 512 : 1500); t.value = ""; if (!blob) return;
      const url = await uploadPic(blob); if (t.dataset.pic === "av") { f.dataset.av = url; f.querySelector(".prof-av").innerHTML = `<img src="${esc(url)}" alt="">`; } else { f.dataset.ban = url; f.querySelector(".prof-ban").style.backgroundImage = `url('${url}')`; } } catch (err) { toast(err.message); } };
  app.onsubmit = async e => { const f = e.target.closest(".acct-form"); if (!f) return; e.preventDefault(); const d = new FormData(f);
    try { await api("/account", {method: "POST", body: JSON.stringify({id: f.dataset.id, name: d.get("name") || "", handle: d.get("handle") || "", bio: d.get("bio"), link: d.get("link"), avatar: f.dataset.av, banner: f.dataset.ban, auto: f.querySelector("[name=auto]") ? !!d.get("auto") : true})});
      S.me = await api("/me"); toast("Saved."); pgAccounts(new URLSearchParams()); } catch (err) { f.querySelector(".err").textContent = err.message; } };
  app.onclick = async e => { const rs = e.target.closest("[data-reset-av]"); if (rs) { rs.closest("form").dataset.av = ""; rs.textContent = "Will use the server picture after you save"; return; }
    const x = e.target.closest("[data-del]"); if (!x || !confirm("Delete this fan account? Its posts stay.")) return;
    try { await api("/account/delete", {method: "POST", body: JSON.stringify({id: x.closest("form").dataset.id})}); S.me = await api("/me"); pgAccounts(new URLSearchParams()); } catch (err) { toast(err.message); } };
}
async function chatSpaces() {            // chats started on HUE that the server list doesn't have yet
  try { const r = await api("/chats"); for (const c of r.chats || []) if (!(S.D.spaces || []).some(s => s.id === c.id)) S.D.spaces.push(c); S.chatWas = Object.fromEntries((r.chats || []).filter(c => c.was).map(c => [c.was, c.id])); } catch {}
}
async function pgMessages(q = new URLSearchParams()) {
  await chatSpaces();
  const chats = (S.D.spaces || []).filter(s => s.section === "dm").sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const icon = s => s.kind === "gc" ? `<span class="av gc-av" aria-hidden="true">${(s.members || []).slice(0, 2).map(m => { const a = artist(m); return av(a ? a.name : "?", a ? a.image : ""); }).join("") || av(s.name, "")}</span>` : (() => { const a = artist((s.members || [])[1]); return a ? av(a.name, a.image) : av(s.name, ""); })();
  app.innerHTML = `<div class="col-m" style="max-width:760px"><div class="row" style="justify-content:space-between"><h1 class="h big" style="margin:0">Messages</h1>${S.me ? `<button class="btn sm" id="newdm" type="button">New message</button>` : ""}</div>
    <p class="sub" style="margin:6px 0 14px">DMs and group chats between OCs. They're posted in the server too.</p>
    <div id="dmform"></div>
    ${chats.length ? `<div class="panel"><div class="alist">${chats.map(s => `<a href="#/dm/${esc(s.id)}">${icon(s)}<span><b>${esc(s.name)}</b><small>${s.kind === "gc" ? "Group chat" : "Direct messages"}${s.pending ? " · starting…" : ""}</small></span></a>`).join("")}</div></div>` : `<div class="panel empty"><b>No chats yet</b>${S.me ? "Start one with New message." : "Sign in to start one."}</div>`}</div>`;
  const open = () => {
    const arts = (S.D.artists || []).slice().sort((a, b) => a.name.localeCompare(b.name)), pick = new Set(q.get("to") ? [q.get("to")] : []);
    $("#dmform").innerHTML = `<form class="panel dm-new" id="dmf"><h2 class="h" style="margin-top:0">New message</h2>
      <div class="field"><label for="dmas">Send as</label><select class="inp" id="dmas">${asOptions(q.get("as") || (S.me.artists[0] || "")).join("")}</select></div>
      <div class="field"><label for="dmq">To</label><div class="dm-picked" id="dmp"></div><input class="inp" id="dmq" type="search" placeholder="Search OCs" autocomplete="off"><div class="dm-list" id="dml" role="listbox" aria-multiselectable="true"></div>
        <p class="note">Pick one OC for a DM, or several for a group chat.</p></div>
      <div class="field" id="dmgn" hidden><label for="dmn">Group chat name (optional)</label><input class="inp" id="dmn" maxlength="90" placeholder="Leave empty to list everyone's names"></div>
      <div class="field"><label for="dmt">First message</label><textarea class="inp" id="dmt" maxlength="2000" placeholder="Say hi"></textarea></div>
      <p class="err" id="dme" role="alert"></p><div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" id="dmx">Cancel</button><button class="btn" id="dmgo">Start chat</button></div></form>`;
    const draw = () => { const k = $("#dmq").value.trim().toLowerCase(), me = $("#dmas").value;
      $("#dmp").innerHTML = [...pick].map(x => { const a = artist(x) || {name: x}; return `<button type="button" class="mchip" data-un="${esc(x)}" aria-label="Remove ${esc(a.name)}">${av(a.name, a.image)}${esc(a.name)} ×</button>`; }).join("");
      $("#dml").innerHTML = arts.filter(a => a.slug !== me && (!k || a.name.toLowerCase().includes(k))).slice(0, 40).map(a => `<button type="button" role="option" aria-selected="${pick.has(a.slug)}" data-pk="${esc(a.slug)}">${av(a.name, a.image)}<span><b>${esc(a.name)}</b><small>${esc(a.position || a.label || "")}</small></span>${pick.has(a.slug) ? "✓" : ""}</button>`).join("") || `<p class="sub">No OCs match.</p>`;
      $("#dmgn").hidden = pick.size < 2; };
    $("#dmf").onclick = e => { const b = e.target.closest("[data-pk]"), u = e.target.closest("[data-un]");
      if (b) { pick.has(b.dataset.pk) ? pick.delete(b.dataset.pk) : pick.add(b.dataset.pk); draw(); } if (u) { pick.delete(u.dataset.un); draw(); }
      if (e.target.id === "dmx") $("#dmform").innerHTML = ""; };
    $("#dmq").oninput = draw; $("#dmas").onchange = () => { pick.delete($("#dmas").value); draw(); }; draw();
    $("#dmf").onsubmit = async e => { e.preventDefault(); const b = $("#dmgo"); b.disabled = true; $("#dme").textContent = "";
      try { const r = await api("/chat/new", {method: "POST", body: JSON.stringify({as: $("#dmas").value, to: [...pick], text: $("#dmt").value, name: $("#dmn").value})});
        S.D.spaces.push(r.chat); toast("Chat started. It shows up in the server within a minute."); location.hash = "#/dm/" + r.space; }
      catch (err) { $("#dme").textContent = err.message; b.disabled = false; } };
    $("#dmq").focus();
  };
  if ($("#newdm")) $("#newdm").onclick = open;
  if (S.me && (q.get("new") || q.get("to"))) open();
}
async function pgChat(id) {
  if (!space(id) || (S.chatWas || {})[id]) await chatSpaces();
  if ((S.chatWas || {})[id]) { location.replace("#/dm/" + S.chatWas[id]); return; }
  const s = space(id); if (!s) { app.innerHTML = `<div class="panel empty"><b>Chat not found</b><a href="#/messages">All messages</a></div>`; return; }
  const r = await api(`/feed?space=${encodeURIComponent(id)}&limit=50`);
  const opts = S.me ? asOptions(S.lastAs && S.lastAs[id] || S.me.artists.find(x => (s.members || []).includes(x)) || S.me.artists[0] || "") : [];
  const mem = (s.members || []).map(m => artist(m)).filter(Boolean);
  app.innerHTML = `<div class="col-m" style="max-width:760px"><a href="#/messages" class="sub" style="font-weight:700">‹ Messages</a><h1 class="h big" style="margin-bottom:4px">${esc(s.name)}</h1>
    ${mem.length ? `<div class="mem-chips" style="margin:0 0 12px">${mem.map(a => `<a class="mchip" href="#/a/${esc(a.slug)}">${av(a.name, a.image)}${esc(a.name)}</a>`).join("")}</div>` : ""}
    <div class="panel chat" id="chat">${r.posts.reverse().map(p => { const a = artist(p.artist), me = p.mine; return `<div class="bub${me ? " me" : ""}" data-id="${esc(p.id)}">${me ? "" : av(a ? a.name : p.author, p.avatar || (a && a.image))}<div><small>${esc(a ? a.name : p.author)} · ${ago(p.ts)}${me || (S.me && S.me.staff) ? ` <button type="button" class="bub-rm" data-rmm="${esc(p.id)}" aria-label="Delete this message">Delete</button>` : ""}</small><p>${md(p.text || "")}</p>${(p.media || []).map(u => mediaEl(u, "")).join("")}</div></div>`; }).join("") || `<p class="sub">No messages yet.</p>`}</div>
    ${S.me ? `<form class="panel row chat-in" id="cf"><select class="inp" id="cas" aria-label="Send as">${opts.join("")}</select><input class="inp" id="ct" placeholder="Message" maxlength="2000" aria-label="Message"><button class="btn">Send</button></form>`
      : `<p class="note"><a href="#/signin">Sign in</a> to reply.</p>`}</div>`;
  $("#chat").scrollTop = 1e9;
  $("#chat").onclick = async e => { const b = e.target.closest("[data-rmm]"); if (!b || !confirm("Delete this message here and in Discord?")) return;
    try { await api("/remove", {method: "POST", body: JSON.stringify({id: b.dataset.rmm})}); b.closest(".bub").remove(); toast("Message deleted."); } catch (err) { toast(err.message); } };
  $("#cf") && ($("#cf").onsubmit = async e => { e.preventDefault(); const t = $("#ct").value.trim(); if (!t) return;
    (S.lastAs ||= {})[id] = $("#cas").value;
    try { await api("/post", {method: "POST", body: JSON.stringify({space: id, as: $("#cas").value, text: t})}); pgChat(id); } catch (err) { toast(err.message); } });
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
  app.innerHTML = `<div class="col-m" style="max-width:760px;margin:0 auto"><a href="javascript:history.back()" class="sub" style="font-weight:700">‹ Back</a>${postCard(p, true)}${staffPinBtns("post", p.id)}${S.me && S.me.staff && p.section !== "notice" ? `<section class="panel eng-box" id="engb"></section>` : ""}
    <section class="panel"><h2 class="h">Comments</h2><div class="cmts" id="cmts">${r.comments.map(cmtHtml).join("") || `<p class="sub" id="nocmt">No comments yet.</p>`}</div>
    ${S.me ? `<form id="cf" style="margin-top:12px"><div class="row">${opts.length > 1 ? `<label class="sr" for="cas">Comment as</label><select class="inp" id="cas" style="width:auto">${opts.join("")}</select>` : ""}</div>
      <label class="sr" for="ct">Your comment</label><textarea class="inp" id="ct" maxlength="1000" placeholder="Write a comment" style="min-height:80px;margin-top:8px"></textarea>
      <div class="row" style="margin-top:8px;justify-content:space-between"><span class="note">Your comment is also posted in the Discord thread.</span><button class="btn">Comment</button></div></form>`
      : `<p class="note" style="margin-top:12px"><a href="#/signin">Sign in with Discord</a> to comment.</p>`}</section></div>`;
  if ($("#engb")) engPanel(p);
  const f = $("#cf");
  if (f) f.onsubmit = async e => { e.preventDefault(); const t = $("#ct").value.trim(); if (!t) return;
    const b = f.querySelector("button"); b.disabled = true;
    try { const c = await api("/comment", {method: "POST", body: JSON.stringify({id: p.id, text: t, as: $("#cas")?.value || ""})}); $("#nocmt")?.remove(); $("#cmts").insertAdjacentHTML("beforeend", cmtHtml(c.comment)); $("#ct").value = ""; }
    catch (err) { toast(err.message); } b.disabled = false; };
  $("#cmts").onclick = async e => { const x = e.target.closest("[data-rmc]"); if (!x || !confirm("Remove this comment?")) return;
    try { await api("/remove", {method: "POST", body: JSON.stringify({type: "comment", id: x.dataset.rmc})}); x.closest(".cmt").remove(); } catch (err) { toast(err.message); } };
}
function folPanel(r) {
  const box = $("#folb"), T = [["flop", "Flop"], ["mediocre", "Mediocre"], ["solid", "Solid"], ["popular", "Popular"], ["viral", "Viral"]];
  const paint = () => { const f = r.fol;
    box.innerHTML = `<div class="row" style="justify-content:space-between"><h2 class="h" style="margin:0">Verification and followers</h2><label class="eng-sw"><input type="checkbox" id="fon"${f.on ? " checked" : ""}> Show made-up numbers</label></div>
      <label class="eng-sw" style="margin:8px 0 2px"><input type="checkbox" id="fver"${r.verified ? " checked" : ""}> Verified ${VBADGE}</label>
      <p class="note">Staff only. ${f.auto ? "Set automatically from the default level." : `Level: <b>${esc((T.find(t => t[0] === f.tier) || ["", "Custom"])[1])}</b>.`} Real follows on HUE are added on top.</p>
      <div class="row eng-tiers">${T.map(([k, l]) => `<button type="button" class="btn ghost sm${f.tier === k && !f.auto ? " on" : ""}" data-fgen="${k}">${l}</button>`).join("")}</div>
      <div class="eng-grid" style="grid-template-columns:1fr 1fr"><label class="eng-n"><span>Followers</span><input class="inp" type="number" min="0" id="ffo" value="${+f.followers || 0}"></label><label class="eng-n"><span>Following</span><input class="inp" type="number" min="0" id="ffg" value="${+f.following || 0}"></label></div>
      <div class="row" style="justify-content:space-between">${f.auto ? "<span></span>" : `<button type="button" class="lnk" id="fauto">Go back to automatic</button>`}<button type="button" class="btn sm" id="fsave">Save</button></div>`; };
  const send = async body => { try { const x = await api("/eng/acct", {method: "POST", body: JSON.stringify({id: r.id, ...body})}); Object.assign(r, x.account); r.fol = x.account.fol;
      $("#folc").textContent = fmtN(r.followers); const st = $$(".prof-stats b"); if (st[2]) st[2].textContent = fmtN(r.following); paint(); toast("Saved."); } catch (err) { toast(err.message); } };
  box.onclick = e => { const g = e.target.closest("[data-fgen]"); if (g) return send({action: "gen", tier: g.dataset.fgen});
    if (e.target.id === "fsave") return send({action: "set", on: $("#fon").checked, followers: +$("#ffo").value, following: +$("#ffg").value});
    if (e.target.id === "fauto") return send({action: "auto"}); };
  box.onchange = e => { if (e.target.id === "fon") send({action: "set", on: e.target.checked});
    if (e.target.id === "fver") send({action: "verify", on: e.target.checked}).then(() => { const h1 = $(".prof-name"); h1.querySelector(".vb")?.remove(); if (r.verified) h1.insertAdjacentHTML("beforeend", " " + VBADGE); }); };
  paint();
}
function engPanel(p) {
  const box = $("#engb"); let e = p.eng ? JSON.parse(JSON.stringify(p.eng)) : null;
  const T = [["flop", "Flop"], ["mediocre", "Mediocre"], ["solid", "Solid"], ["popular", "Popular"], ["viral", "Viral"]];
  const num = (k, l) => `<label class="eng-n"><span>${l}</span><input class="inp" type="number" min="0" data-k="${k}" value="${e ? +e[k] || 0 : 0}"></label>`;
  const mins = ms => ms < 3600e3 ? Math.round(ms / 60e3) + " min" : (ms / 3600e3).toFixed(1).replace(/\.0$/, "") + " h";
  const paint = () => { box.innerHTML = `<div class="row" style="justify-content:space-between"><h2 class="h" style="margin:0">Likes and comments</h2>
      ${e ? `<label class="eng-sw"><input type="checkbox" id="eon"${e.on ? " checked" : ""}> Show made-up numbers</label>` : ""}</div>
    <p class="note">Staff only. ${e ? `Level: <b>${esc((T.find(t => t[0] === e.tier) || ["", "Custom"])[1])}</b>. These are the final numbers; the post climbs towards them${e.ramp < .01 ? " — set to show them straight away" : " over the first hours"}.` : "This post has no made-up numbers yet."}</p>
    <div class="row eng-tiers">${T.map(([k, l]) => `<button type="button" class="btn ghost sm${e && e.tier === k ? " on" : ""}" data-gen="${k}">${l}</button>`).join("")}</div>
    ${e ? `<div class="eng-grid">${num("likes", "Likes")}${num("comments", "Comments")}${num("shares", "Reposts and shares")}${num("views", "Views")}</div>
      <label class="eng-sw"><input type="checkbox" id="einst"${e.ramp < .01 ? " checked" : ""}> Show the full numbers straight away</label>
      <h3 class="eng-h">Comments from invented fans</h3>
      <div id="efc">${(e.fc || []).map((c, i) => `<div class="eng-c" data-i="${i}"><input class="inp" data-f="name" value="${esc(c.name)}" aria-label="Name" maxlength="40"><input class="inp" data-f="handle" value="${esc(c.handle)}" aria-label="@handle" maxlength="30">
        <input class="inp eng-ct" data-f="text" value="${esc(c.text)}" aria-label="Comment" maxlength="300"><span class="eng-t" title="Appears this long after the post">+${mins(c.dt)}</span><button type="button" class="lnk" data-del="${i}" aria-label="Delete this comment">Delete</button></div>`).join("") || `<p class="sub">None.</p>`}</div>
      <div class="row" style="margin-top:10px;justify-content:space-between"><button type="button" class="btn ghost sm" id="eadd">Add a comment</button>
        <span class="row"><button type="button" class="lnk" id="eclr">Remove made-up numbers</button><button type="button" class="btn sm" id="esave">Save</button></span></div>` : ""}
    <div class="eng-rep"><button type="button" class="btn ghost sm" id="erep">Repost in Discord</button><span class="note">Deletes this post's Discord copy and posts it again in the current style, with the like, comment, share and save buttons.</span></div>`; };
  const send = async body => { try { const r = await api("/eng", {method: "POST", body: JSON.stringify({id: p.id, ...body})}); e = r.eng; paint(); toast("Saved. Refresh to see it on the post."); } catch (err) { toast(err.message); } };
  const read = () => { box.querySelectorAll("[data-k]").forEach(i => e[i.dataset.k] = +i.value || 0);
    box.querySelectorAll(".eng-c").forEach(r => { const c = e.fc[+r.dataset.i]; r.querySelectorAll("[data-f]").forEach(i => c[i.dataset.f] = i.value); }); };
  box.onclick = ev => { const g = ev.target.closest("[data-gen]");
    if (g) { if (e && !confirm("Make new numbers and comments at this level? Your edits on this post will be replaced.")) return; return send({action: "gen", tier: g.dataset.gen}); }
    const dl = ev.target.closest("[data-del]"); if (dl) { read(); e.fc.splice(+dl.dataset.del, 1); paint(); return; }
    if (ev.target.id === "eadd") { read(); const last = e.fc.length ? e.fc[e.fc.length - 1].dt : 0; e.fc.push({name: "", handle: "", text: "", dt: last + 5 * 60e3}); paint(); box.querySelector(".eng-c:last-child [data-f=name]")?.focus(); return; }
    if (ev.target.id === "esave") { read(); return send({action: "set", on: $("#eon").checked, instant: $("#einst").checked, likes: e.likes, comments: e.comments, shares: e.shares, views: e.views, fc: e.fc}); }
    if (ev.target.id === "erep" && confirm("Delete this post's Discord copy and post it again?")) return api("/eng", {method: "POST", body: JSON.stringify({id: p.id, action: "repost"})}).then(() => toast("Reposting in Discord within a minute.")).catch(err => toast(err.message));
    if (ev.target.id === "eclr" && confirm("Remove the made-up numbers and comments from this post?")) return send({action: "clear"}); };
  box.onchange = ev => { if (ev.target.id === "eon") { read(); send({action: "set", on: ev.target.checked}); } };
  paint();
}
function cmtHtml(c) {
  if (c.fake) return `<div class="cmt">${av(c.author, "")}<div style="min-width:0;flex:1"><b>${esc(c.author)}</b> <span class="meta">@${esc(c.handle)} · ${ago(c.ts)}</span><p>${md(c.text)}</p></div></div>`;
  const a = c.artist && artist(c.artist), name = a ? a.name : c.author;
  return `<div class="cmt${a ? " artist" : ""}">${av(name, c.avatar || (a && a.image))}<div style="min-width:0;flex:1"><b>${esc(name)}</b> <span class="meta">${a ? "Artist · " : ""}${ago(c.ts)}</span>
    <p>${md(c.text)}</p>${c.mine || (S.me && S.me.staff) ? `<button class="lnk" data-rmc="${esc(c.id)}" type="button">Remove</button>` : ""}</div></div>`;
}
function asOptions(sel = "") {
  if (!S.me) return [];
  sel = sel || activeAs();
  const o = (v, t) => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(t)}</option>`;
  const out = [];
  if (S.me.staff) out.push(`<optgroup label="As the label">${o("@me", `${S.me.user.name} (${S.me.owner ? "Owner" : "Staff"})`)}${o("@vivid", "VIVID Entertainment (official)")}</optgroup>`);
  if (S.me.artists.length) out.push(`<optgroup label="Your artists">${S.me.artists.map(s => o(s, (artist(s) || {name: s}).name)).join("")}</optgroup>`);
  out.push(`<optgroup label="As a fan">${o("", `${S.me.user.name} (you)`)}${(S.me.fans || []).map(f => o(f.id, f.name + (f.handle ? " @" + f.handle : ""))).join("")}</optgroup>`);
  return out;
}
function pgWrite(q) {
  if (!S.me) { app.innerHTML = `<div class="panel empty" style="max-width:560px;margin:0 auto"><b>Sign in to post</b>HUE uses your Discord account.<div style="margin-top:14px"><a class="btn" href="#/signin">Sign in with Discord</a></div></div>`; return; }
  const sp = (S.D.spaces || []).filter(s => s.section !== "dm" && (s.section === "weverse" || s.section === "sns" || S.me.staff || (s.section === "live" && S.me.artists.length)));
  const tidy = n => n.replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^./, c => c.toUpperCase());
  const label = s => s.section === "weverse" ? spaceName(s) : s.section === "live" ? "Live" : s.section === "sns" ? PLAT[s.platform] || s.name : s.section === "notice" ? "Notices" : "Releases · " + tidy(s.name);
  app.innerHTML = `<form class="panel" id="wf" style="max-width:640px;margin:0 auto"><h1 class="h big">Write a post</h1>
    <div class="field"><label for="wsp">Where</label><select class="inp" id="wsp">${sp.map(s => `<option value="${esc(s.id)}"${s.id === q.get("space") ? " selected" : ""}>${esc(label(s))}</option>`).join("")}</select></div>
    <div class="field"><label for="was">Post as</label><select class="inp" id="was">${asOptions(q.get("as") || "").join("")}</select></div>
    <div class="field" id="wtf" hidden><label for="wt">Title</label><input class="inp" id="wt" maxlength="200"></div>
    <div class="field" id="wsg" hidden><label for="wsn">Song (optional)</label><div class="row" style="gap:8px;flex-wrap:nowrap"><input class="inp" id="wsn" maxlength="120" placeholder="Song · Artist"><input class="inp" id="wsu" maxlength="300" placeholder="Spotify link"></div></div>
    <div class="field"><label for="wx">Post</label><textarea class="inp" id="wx" maxlength="2000" placeholder="What's happening?"></textarea></div>
    <div class="field"><label for="wf1" id="wfl">Photos and videos (up to 10)</label><input type="file" id="wf1" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple><p class="note" id="wfn">Pictures up to 6 MB, videos up to 50 MB.</p><div class="thumbs" id="wth"></div></div>
    <div class="field" id="wlk" hidden><label for="wl">Or share a link (optional)</label><input class="inp" id="wl" type="url" maxlength="400" placeholder="https://youtube.com/watch?v=… or a TikTok link"><p class="note">You can upload a video, share a link, or both. The link plays right inside the post.</p></div>
    <p class="err" id="we" role="alert"></p>
    <div class="row" style="justify-content:space-between"><span class="note">It appears here straight away and in the Discord within a minute.</span><button class="btn" id="wgo">Post</button></div></form>`;
  if (!sp.length) { $("#wf").innerHTML = `<div class="empty"><b>Nowhere to post yet</b>Communities appear once Kairo syncs the Discord.</div>`; return; }
  const media = [];
  const upd = () => { const s = space($("#wsp").value); $("#wtf").hidden = !(s && (s.section === "notice" || s.section === "release" || s.platform === "youtube"));
    S.maxPics = s && s.platform === "twitter" ? 4 : 10;
    $("#wfl").textContent = s && s.platform === "youtube" ? "Video and thumbnail" : s && s.platform === "tiktok" ? "Video, or photos for a photo post" : `Photos and videos (up to ${S.maxPics})`;
    $("#wfn").textContent = s && s.platform === "youtube" ? "Upload the video (up to 50 MB). Add a picture too if you want your own thumbnail." : "Pictures up to 6 MB, videos up to 50 MB.";
    $("#wlk").hidden = !(s && (s.platform === "youtube" || s.platform === "tiktok"));
    if (media.length > S.maxPics) { media.length = S.maxPics; thumbs(); }
    $("#wsg").hidden = !(s && (s.platform === "instagram" || s.platform === "tiktok"));
    if (s && s.section === "notice" && S.me.staff && !$("#was").dataset.touched) $("#was").value = "@me"; };
  $("#was").onchange = () => { $("#was").dataset.touched = 1; };
  $("#wsp").onchange = upd; upd();
  const thumbs = () => { $("#wth").innerHTML = media.map((u, i) => `<div>${isVid(u) ? `<video src="${esc(u)}#t=0.3" muted preload="metadata" aria-label="Video ${i + 1}"></video>` : `<img src="${esc(u)}" alt="Picture ${i + 1}">`}<button type="button" data-i="${i}" aria-label="Remove picture ${i + 1}">×</button></div>`).join(""); };
  $("#wth").onclick = e => { const b = e.target.closest("[data-i]"); if (b) { media.splice(+b.dataset.i, 1); thumbs(); } };
  $("#wf1").onchange = async e => {
    for (const f of [...e.target.files].slice(0, (S.maxPics || 10) - media.length)) {
      $("#we").textContent = "Uploading " + f.name + "…";
      try { const r = await upload(f, pc => { $("#we").textContent = `Uploading ${f.name}… ${pc}%`; }); media.push(r.url); thumbs(); $("#we").textContent = ""; }
      catch (err) { $("#we").textContent = err.message; }
    }
    e.target.value = "";
  };
  $("#wf").onsubmit = async e => { e.preventDefault(); const b = $("#wgo"); b.disabled = true; $("#we").textContent = "";
    try { const r = await api("/post", {method: "POST", body: JSON.stringify({space: $("#wsp").value, as: $("#was").value, title: $("#wt").value, text: $("#wx").value, media,
        song: $("#wsg").hidden || !$("#wsn").value.trim() ? null : {name: $("#wsn").value, url: $("#wsu").value.trim()}, link: $("#wlk").hidden ? "" : $("#wl").value.trim()})});
      toast("Posted."); location.hash = "#/p/" + r.id; }
    catch (err) { $("#we").textContent = err.message; b.disabled = false; } };
}
function pgMe(q = new URLSearchParams()) {
  if (!S.me) return pgSignin(new URLSearchParams());
  const u = S.me.user, tabs = `<div class="tabs me-tabs" style="max-width:640px;margin:0 auto 14px"><a class="tab${q.get("tab") ? "" : " on"}" href="#/me">You</a><a class="tab${q.get("tab") === "saved" ? " on" : ""}" href="#/me?tab=saved">Saved</a><a class="tab${q.get("tab") === "members" ? " on" : ""}" href="#/me?tab=members">Members</a></div>`;
  if (q.get("tab") === "members") return pgMembers(tabs);
  if (q.get("tab") === "saved") { app.innerHTML = tabs + `<div class="col-m" style="max-width:640px;margin:0 auto" id="svl"></div>`; return feedInto($("#svl"), {saved: 1}, "<b>Nothing saved yet</b>Tap the bookmark on a post, here or under posts in Discord."); }
  app.innerHTML = tabs + `<div class="panel" style="max-width:640px;margin:0 auto"><div class="row">${av(u.name, u.avatar)}<div><b style="font-size:18px">${esc(u.name)}</b><div class="sub">Signed in with Discord${S.me.staff ? " · Staff" : ""}</div></div></div>
    <h2 class="h" style="margin-top:22px">Your artists</h2>
    ${S.me.artists.length ? `<div class="alist">${S.me.artists.map(s => { const a = artist(s) || {name: s}; return `<a href="#/a/${esc(s)}">${av(a.name, a.image)}<span><b>${esc(a.name)}</b><small>${esc(a.position || "")}</small></span></a>`; }).join("")}</div>`
      : `<p class="sub">You don't own a VIVID OC yet. Staff link OCs to their owners in the server; once one is yours, you can post as them here.</p>`}
    <h2 class="h" style="margin-top:22px">Social accounts</h2><p class="sub">Your OCs' profiles and your fan accounts live under Social.</p><a class="btn ghost sm" href="#/accounts">Manage accounts</a>
    <div class="row" style="margin-top:22px"><a class="btn" href="#/write">Write a post</a><a class="btn ghost" href="#/settings">Settings</a><button class="btn ghost" id="so" type="button">Sign out</button></div></div>`;
  $("#so").onclick = () => { localStorage.removeItem("hue-token"); S.tok = ""; S.me = null; whoBox(); location.hash = "#/"; };
}
async function pgMembers(tabs) {
  app.innerHTML = tabs + `<div class="panel" style="max-width:640px;margin:0 auto"><h1 class="h">Members</h1><p class="sub">Everyone who has signed in to HUE and everyone who owns a VIVID OC, with their Discord.</p>
    <input class="inp" id="mq" type="search" placeholder="Search names, OCs or fan accounts" aria-label="Search members" style="margin:14px 0 4px"><div id="ml"><div class="skel"></div></div></div>`;
  let all = [];
  try { all = (await api("/members")).members || []; } catch (err) { $("#ml").innerHTML = `<p class="err">${esc(err.message)}</p>`; return; }
  const row = m => `<div class="mem">${av(m.name || m.user || "?", m.avatar)}<div class="mem-main">
      <div class="mem-top"><b>${esc(m.name || m.user || "Unknown member")}</b>${m.owner ? `<span class="badge">Owner</span>` : m.staff ? `<span class="badge">Staff</span>` : ""}${m.onHue ? "" : `<span class="badge dim">Not on HUE yet</span>`}</div>
      <div class="mem-sub"><a href="https://discord.com/users/${esc(m.id)}" target="_blank" rel="noopener">${m.user ? "@" + esc(m.user) : "Discord profile"}</a>${m.last ? ` · on HUE ${ago(m.last)}` : ""}</div>
      ${m.ocs.length ? `<div class="mem-chips"><span>OCs</span>${m.ocs.map(o => `<a class="mchip" href="#/a/${esc(o.slug)}">${av(o.name, o.image)}${esc(o.name)}</a>`).join("")}</div>` : ""}
      ${m.fans.length ? `<div class="mem-chips"><span>Fan accounts</span>${m.fans.map(f => `<a class="mchip" href="#/u/${encodeURIComponent(f.id)}">${av(f.name, f.avatar)}@${esc(f.handle || f.name)}</a>`).join("")}</div>` : ""}</div></div>`;
  const draw = () => { const k = $("#mq").value.trim().toLowerCase();
    const L = all.filter(m => !k || [m.name, m.user, ...m.ocs.map(o => o.name), ...m.fans.map(f => f.name + " " + f.handle)].join(" ").toLowerCase().includes(k));
    $("#ml").innerHTML = L.length ? L.map(row).join("") : `<div class="empty">No one matches "${esc(k)}".</div>`; };
  $("#mq").oninput = draw; draw();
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
  let gear = `<a class="gear" href="#/settings" aria-label="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg></a>`;
  const fresh = `<button class="gear" type="button" id="hardref" aria-label="Refresh HUE" title="Refresh (loads the newest version)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button>`;
  gear = fresh + gear;
  $("#who").innerHTML = S.me ? `${gear}<a class="btn sm" href="#/write">Post</a><a href="#/me" aria-label="Your profile">${av(S.me.user.name, S.me.user.avatar)}</a>` : gear + `<a class="btn" href="#/signin">Sign in<span class="long">&nbsp;with Discord</span></a>`;
}
// ---------------------------------------------------------------- router
async function route() {
  const [path, qs] = location.hash.replace(/^#/, "").split("?"), q = new URLSearchParams(qs || ""), seg = (path || "/").split("/").filter(Boolean);
  const nav = {"": "home", feed: "feed", artists: "artists", a: "artists", s: "artists", social: "social", u: "social", accounts: "social", messages: "social", dm: "social", releases: "releases", notices: "notices", live: "live", write: "write", me: "me", members: "me", signin: "me", settings: "me"}[seg[0] || ""] || "";
  $$("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === nav));
  window.scrollTo(0, 0); app.onclick = app.onchange = app.onsubmit = null;
  if (seg.length && S.editing) { S.editing = false; S.draft = null; applyLook(); }
  $(".drawer")?.remove();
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
    else if (seg[0] === "social") pgSocial(q);
    else if (seg[0] === "messages") await pgMessages(q);
    else if (seg[0] === "u") await pgUser(decodeURIComponent(seg[1] || ""), q);
    else if (seg[0] === "accounts") await pgAccounts(q);
    else if (seg[0] === "dm") await pgChat(decodeURIComponent(seg[1] || ""));
    else if (seg[0] === "me") pgMe(q);
    else if (seg[0] === "members") pgMe(new URLSearchParams("tab=members"));
    else if (seg[0] === "settings") pgSettings();
    else if (seg[0] === "signin") pgSignin(q);
    else app.innerHTML = `<div class="panel empty"><b>Page not found</b><a href="#/">Back to the feed</a></div>`;
  } catch (e) { app.innerHTML = `<div class="panel empty"><b>Something went wrong</b>${esc(e.message)}</div>`; }
  document.title = (app.querySelector("h1")?.textContent?.trim() ? app.querySelector("h1").textContent.trim() + " · " : "") + "HUE by VIVID";
}
async function boot() {
  if (!S.D) S.D = await fetch("data.json?" + Date.now()).then(r => r.json()).catch(() => ({api: "", artists: [], spaces: []}));
  applyLook();
  if (S.D.api && !S.site) { try { S.site = (await api("/site")).site; } catch {} applyLook(); }
  if (S.tok && S.D.api) { try { const m = await api("/me"); S.me = m.user ? m : null; } catch { S.me = null; } if (!S.me) { localStorage.removeItem("hue-token"); S.tok = ""; } }
  if (!S.D.api) { whoBox(); $("#who").innerHTML = ""; app.innerHTML = `<section class="hero"><div class="hero-in"><div class="hero-txt"><div class="eyebrow">VIVID Entertainment</div><h1>HUE is almost here.</h1><p>The home of VIVID's artists is being set up. Posts, lives, releases and notices from the server will appear here soon.</p></div><img class="hero-img" src="vivid-ent.jpg" alt="VIVID Entertainment"></div></section>`; return; }
  whoBox(); route();
}
addEventListener("hashchange", route);
// refresh button: pull the newest files past the browser cache, then reload
document.addEventListener("click", async e => {
  const b = e.target.closest("#hardref"); if (!b) return;
  b.classList.add("spin");
  await Promise.all(["./", "index.html", "app.js", "style.css", "data.json"].map(u => fetch(u, {cache: "reload"}).catch(() => {})));
  location.reload();
});
boot();
