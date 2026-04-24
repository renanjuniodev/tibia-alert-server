const panelUser = localStorage.getItem("panelUser");
const panelRole = localStorage.getItem("panelRole");

if (!panelUser || (panelRole !== "leader" && panelRole !== "admin")) {
  window.location.href = "/login.html";
}

const userLabel = document.getElementById("userLabel");
const guildName = document.getElementById("guildName");
const guildWorld = document.getElementById("guildWorld");
const watchListContainer = document.getElementById("watchListContainer");
const status = document.getElementById("status");
const addBtn = document.getElementById("addBtn");
const newPlayerInput = document.getElementById("newPlayer");

const memberGroup = document.getElementById("memberGroup");
const pokeUser = document.getElementById("pokeUser");
const pokeMessage = document.getElementById("pokeMessage");
const sendPokeBtn = document.getElementById("sendPokeBtn");
const pokeStatus = document.getElementById("pokeStatus");
const sendGroupPokeBtn = document.getElementById("sendGroupPokeBtn");

const syncGuildBtn = document.getElementById("syncGuildBtn");
const syncGuildStatus = document.getElementById("syncGuildStatus");

userLabel.textContent = panelUser;

async function loadGuild() {
  status.textContent = "";

  const res = await fetch(`/api/leader/guild?user=${encodeURIComponent(panelUser)}`);
  const data = await res.json();

  if (!res.ok) {
    status.textContent = data.error || "Erro ao carregar guild";
    status.className = "error";
    return;
  }

  guildName.textContent = data.name;
  guildWorld.textContent = data.world;

  renderWatchList(data.watchList || []);
}

async function loadMembers() {
  const group = memberGroup ? memberGroup.value : "all";

  const res = await fetch(
    `/api/leader/members?user=${encodeURIComponent(panelUser)}&group=${encodeURIComponent(group)}`
  );

  const data = await res.json();

  if (!res.ok) {
    pokeStatus.textContent = data.error || "Erro ao carregar membros";
    pokeStatus.className = "error";
    return;
  }

  const membersList = document.getElementById("membersList");

  membersList.innerHTML = "";
  pokeUser.value = "";

  data.forEach(member => {
    const option = document.createElement("option");

    const rankInfo = member.rank ? ` - ${member.rank}` : "";
    const levelInfo = member.level ? ` - Lv ${member.level}` : "";
    const vocationInfo = member.vocation ? ` - ${member.vocation}` : "";

    option.value = member.user;
    option.label = `${member.user}${rankInfo}${levelInfo}${vocationInfo}`;

    membersList.appendChild(option);
  });
}

async function sendGroupPoke() {
  const group = memberGroup.value;
  const message = pokeMessage.value.trim();

  if (!group) {
    pokeStatus.textContent = "Selecione um grupo";
    pokeStatus.className = "error";
    return;
  }

  if (!message) {
    pokeStatus.textContent = "Digite uma mensagem";
    pokeStatus.className = "error";
    return;
  }

  const res = await fetch("/api/pokes/send-group", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      fromUser: panelUser,
      group,
      message
    })
  });

  const data = await res.json();

  if (!res.ok) {
    pokeStatus.textContent = data.error || "Erro ao enviar poke em grupo";
    pokeStatus.className = "error";
    return;
  }

  pokeStatus.textContent = `Poke enviado para ${data.sent} membros`;
  pokeStatus.className = "success";
  pokeMessage.value = "";
}

async function syncGuildMembers() {
  syncGuildStatus.textContent = "Sincronizando...";
  syncGuildStatus.className = "";

  const res = await fetch("/api/leader/sync-guild-members", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      user: panelUser
    })
  });

  const data = await res.json();

  if (!res.ok) {
    syncGuildStatus.textContent = data.error || "Erro ao sincronizar guild";
    syncGuildStatus.className = "error";
    return;
  }

  syncGuildStatus.textContent =
    `Sincronizado: ${data.added} adicionados, ${data.updated} atualizados, ${data.reactivated} reativados, ${data.deactivated} desativados.`;

  syncGuildStatus.className = "success";

  await loadMembers();
}

function renderWatchList(list) {
  watchListContainer.innerHTML = "";

  if (!list.length) {
    watchListContainer.innerHTML = "<p>Nenhum player na lista.</p>";
    return;
  }

  list.forEach(player => {
    const row = document.createElement("div");
    row.className = "player-row";

    const name = document.createElement("span");
    name.textContent = player;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "Remover";
    removeBtn.addEventListener("click", () => removePlayer(player));

    row.appendChild(name);
    row.appendChild(removeBtn);

    watchListContainer.appendChild(row);
  });
}

async function addPlayer() {
  const player = newPlayerInput.value.trim();

  if (!player) {
    status.textContent = "Digite um nome";
    status.className = "error";
    return;
  }

  const res = await fetch("/api/leader/watchlist/add", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      user: panelUser,
      player
    })
  });

  const data = await res.json();

  if (!res.ok) {
    status.textContent = data.error || "Erro ao adicionar";
    status.className = "error";
    return;
  }

  status.textContent = "Player adicionado com sucesso";
  status.className = "success";
  newPlayerInput.value = "";
  renderWatchList(data.watchList || []);
}

async function removePlayer(player) {
  const res = await fetch("/api/leader/watchlist/remove", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      user: panelUser,
      player
    })
  });

  const data = await res.json();

  if (!res.ok) {
    status.textContent = data.error || "Erro ao remover";
    status.className = "error";
    return;
  }

  status.textContent = "Player removido com sucesso";
  status.className = "success";
  renderWatchList(data.watchList || []);
}

async function sendPoke() {
  const toUser = pokeUser.value.trim();
  const message = pokeMessage.value.trim();

  if (!toUser) {
    pokeStatus.textContent = "Digite ou selecione um membro";
    pokeStatus.className = "error";
    return;
  }

  if (!message) {
    pokeStatus.textContent = "Digite uma mensagem";
    pokeStatus.className = "error";
    return;
  }

  const res = await fetch("/api/pokes/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      fromUser: panelUser,
      toUser,
      message
    })
  });

  const data = await res.json();

  if (!res.ok) {
    pokeStatus.textContent = data.error || "Erro ao enviar poke";
    pokeStatus.className = "error";
    return;
  }

  pokeStatus.textContent = `Poke enviado para ${toUser}`;
  pokeStatus.className = "success";
  pokeMessage.value = "";
  pokeUser.value = "";
}

addBtn.addEventListener("click", addPlayer);
sendPokeBtn.addEventListener("click", sendPoke);
syncGuildBtn.addEventListener("click", syncGuildMembers);
sendGroupPokeBtn.addEventListener("click", sendGroupPoke);

if (memberGroup) {
  memberGroup.addEventListener("change", loadMembers);
}

loadGuild();
loadMembers();