"use strict";
const $ = id => document.getElementById(id);
let items = [];
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function render() {
  $("items").innerHTML = items.map(x => `<article class="card"><div class="cardtop"><span class="dot"></span><button class="remove" data-remove="${escapeHtml(x.id)}" aria-label="Remove item">×</button></div><h3>${escapeHtml(x.name)}</h3>${x.url ? `<a href="#" data-link="${escapeHtml(x.url)}">Open product link ↗</a>` : "<p class='muted'>No link added</p>"}<p class="muted">${new Date(x.createdAt).toLocaleDateString()}</p></article>`).join("");
  $("empty").classList.toggle("hidden", items.length > 0);
}
document.querySelectorAll(".nav").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".nav").forEach(x => x.classList.toggle("active", x === b));
  document.querySelectorAll(".view").forEach(x => x.classList.toggle("hidden", x.id !== b.dataset.view));
  $("heading").textContent = b.dataset.view === "wishlist" ? "My wishlist" : b.dataset.view === "assistant" ? "AI studio" : "Settings";
}));
$("add-form").addEventListener("submit", async e => {
  e.preventDefault(); const name = $("item-name").value.trim(); if (!name) return;
  const url = $("item-url").value.trim();
  if (url) { try { const u = new URL(url); if (!["http:","https:"].includes(u.protocol) || u.username || u.password) throw Error(); } catch { $("item-url").setCustomValidity("Enter a valid HTTP or HTTPS link."); $("item-url").reportValidity(); return; } }
  $("item-url").setCustomValidity("");
  items.unshift({ id: crypto.randomUUID(), name, url, createdAt: Date.now() });
  items = await window.wishlist.writeItems(items); e.target.reset(); render();
});
$("items").addEventListener("click", async e => {
  const id = e.target.dataset.remove; if (id) { items = await window.wishlist.writeItems(items.filter(x => x.id !== id)); render(); }
  const link = e.target.dataset.link; if (link) { e.preventDefault(); $("status").textContent = "Links can be copied into your browser."; }
});
$("save").addEventListener("click", async () => {
  try { await window.wishlist.saveKey($("key").value); $("key").value = ""; $("status").textContent = "API key saved securely."; }
  catch (e) { $("status").textContent = e.message; }
});
$("ask").addEventListener("click", async () => {
  $("answer").textContent = "Thinking…";
  try { $("answer").textContent = await window.wishlist.complete({ provider: $("provider").value, endpoint: $("endpoint").value, model: $("model").value, prompt: $("prompt").value + "\n\nWishlist: " + items.map(x => x.name).join(", ") }); }
  catch (e) { $("answer").textContent = e.message; }
});
(async () => { try { items = await window.wishlist.readItems(); render(); const configured = await window.wishlist.keyStatus(); $("status").textContent = configured ? "An encrypted API key is saved on this device." : "No API key saved yet."; } catch (e) { $("empty").textContent = e.message; } })();
