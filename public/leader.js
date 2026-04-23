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

const pokeUser = document.getElementById("pokeUser");
const pokeMessage = document.getElementById("pokeMessage");
const sendPokeBtn = document.getElementById("sendPokeBtn");
const pokeStatus = document.getElementById("pokeStatus");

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
  const res = await fetch(`/api/leader/members?user=${encodeURIComponent(panelUser)}`);
  const data = await res.json();

  if (!res.ok) {
    pokeStatus.textContent = data.error || "Erro ao carregar membros";
    pokeStatus.className = "error";
    return;
  }

  pokeUser.innerHTML = `<option value="">Selecione um membro</option>`;

  data.forEach(member => {
    const option = document.createElement("option");
    option.value = member.user;
    option.textContent = member.user;
    pokeUser.appendChild(option);
  });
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
  const toUser = pokeUser.value;
  const message = pokeMessage.value.trim();

  if (!toUser) {
    pokeStatus.textContent = "Selecione um membro";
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

loadGuild();
loadMembers();