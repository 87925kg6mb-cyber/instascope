const $ = (id) => document.getElementById(id);
let currentProfile = null;
let currentMedia = [];

function showMessage(message) {
  $("message").textContent = message;
  $("message").classList.remove("hidden");
}
function hideMessage() { $("message").classList.add("hidden"); }
function fmt(value) {
  return value === null || value === undefined ? "—" : new Intl.NumberFormat("pt-BR").format(value);
}
async function checkHealth() {
  try {
    const r = await fetch("/api/health");
    const data = await r.json();
    $("connectionText").textContent = data.metaConfigured ? "Integração Meta configurada" : "Aguardando configuração da Meta";
    document.querySelector(".status-dot").style.background = data.metaConfigured ? "#65d99c" : "#f0b65b";
  } catch {
    $("connectionText").textContent = "Servidor indisponível";
  }
}
$("searchForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = $("username").value.trim().replace(/^@/, "");
  if (!username) return;
  hideMessage();
  $("results").classList.add("hidden");
  $("searchButton").disabled = true;
  $("searchButton").innerHTML = "Consultando…";
  try {
    const response = await fetch("/api/profile", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username })
    });
    const data = await response.json();
    if (!response.ok) throw new Error([data.error, data.detail].filter(Boolean).join(" "));
    currentProfile = data.profile;
    currentMedia = data.media || [];
    renderProfile(data);
  } catch (error) {
    showMessage(error.message || "Não foi possível consultar esse perfil.");
  } finally {
    $("searchButton").disabled = false;
    $("searchButton").innerHTML = 'Analisar perfil <span>↗</span>';
  }
});
function renderProfile(data) {
  const p = data.profile;
  $("displayName").textContent = p.name || p.username;
  $("handle").textContent = "@" + p.username;
  $("bio").textContent = p.biography || "Este perfil não disponibilizou biografia.";
  $("followers").textContent = fmt(p.followers);
  $("following").textContent = fmt(p.following);
  $("posts").textContent = fmt(p.posts);
  $("sourceLabel").textContent = data.source;
  $("profileLink").href = `https://www.instagram.com/${encodeURIComponent(p.username)}/`;
  if (p.picture) $("avatar").style.backgroundImage = `url("${p.picture}")`;
  $("postCount").textContent = `${currentMedia.length} publicação(ões) recebida(s)`;
  $("mediaGrid").innerHTML = "";
  if (!currentMedia.length) {
    $("mediaGrid").innerHTML = '<div class="message">A API não retornou publicações recentes para este perfil.</div>';
  } else {
    currentMedia.forEach((m) => {
      const a = document.createElement("a");
      a.className = "media-card"; a.href = m.permalink || "#"; a.target = "_blank"; a.rel = "noreferrer";
      const thumb = document.createElement("div"); thumb.className = "media-thumb";
      if (m.url && (m.type === "IMAGE" || m.type === "CAROUSEL_ALBUM")) thumb.style.backgroundImage = `url("${m.url}")`;
      else thumb.textContent = m.type === "VIDEO" ? "▶" : "▧";
      const info = document.createElement("div"); info.className = "media-info";
      const caption = document.createElement("p"); caption.textContent = m.caption || "Sem legenda";
      const stats = document.createElement("div"); stats.className = "media-stats";
      stats.textContent = `♡ ${fmt(m.likes)}　◌ ${fmt(m.comments)}`;
      info.append(caption, stats); a.append(thumb, info); $("mediaGrid").append(a);
    });
  }
  $("analysisOutput").classList.add("hidden");
  $("results").classList.remove("hidden");
  $("results").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("analyzeButton").addEventListener("click", async () => {
  if (!currentProfile) return;
  const button = $("analyzeButton");
  button.disabled = true; button.textContent = "Analisando…";
  $("analysisOutput").classList.remove("hidden");
  $("analysisOutput").textContent = "A IA está analisando os dados recebidos…";
  try {
    const r = await fetch("/api/analyze", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: currentProfile, media: currentMedia })
    });
    const data = await r.json();
    if (!r.ok) throw new Error([data.error, data.detail].filter(Boolean).join(" "));
    $("analysisOutput").textContent = data.analysis;
  } catch (error) {
    $("analysisOutput").textContent = error.message;
  } finally {
    button.disabled = false; button.textContent = "Gerar análise ✦";
  }
});
checkHealth();