const express = require("express");
const cors = require("cors");
const axios = require("axios");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;

const usersPath = path.join(__dirname, "data", "users.json");
const guildsPath = path.join(__dirname, "data", "guilds.json");
const pokesPath = path.join(__dirname, "data", "pokes.json");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

let cache = {};

// login simples
app.post("/api/login", (req, res) => {
  const { user, pass } = req.body;

  const users = readJson(usersPath);

  const foundUser = users.find(
    u =>
      u.user.toLowerCase().trim() === String(user).toLowerCase().trim() &&
      u.pass === pass &&
      u.active === true
  );

  if (!foundUser) {
    return res.status(401).json({ error: "Login inválido" });
  }

  return res.json({
    user: foundUser.user,
    role: foundUser.role,
    guildId: foundUser.guildId
  });
});

// config usada pela extensão
app.get("/api/config", (req, res) => {
  const { user } = req.query;

  if (!user) {
    return res.status(400).json({ error: "User required" });
  }

  const users = readJson(usersPath);
  const guilds = readJson(guildsPath);

  const foundUser = users.find(
    u => u.user.toLowerCase().trim() === String(user).toLowerCase().trim()
  );

  if (!foundUser) {
    return res.status(404).json({ error: "Usuário não encontrado" });
  }

  if (!foundUser.active) {
    return res.status(403).json({ error: "Usuário inativo" });
  }

  const guild = guilds.find(g => g.id === foundUser.guildId);

  if (!guild) {
    return res.status(404).json({ error: "Guild não encontrada" });
  }

  return res.json({
    user: foundUser.user,
    role: foundUser.role,
    guild: guild.name,
    world: guild.world,
    watchList: guild.watchList
  });
});

// painel do líder - buscar dados da guild
app.get("/api/leader/guild", (req, res) => {
  const { user } = req.query;

  if (!user) {
    return res.status(400).json({ error: "User required" });
  }

  const users = readJson(usersPath);
  const guilds = readJson(guildsPath);

  const foundUser = users.find(
    u => u.user.toLowerCase().trim() === String(user).toLowerCase().trim()
  );

  if (!foundUser) {
    return res.status(404).json({ error: "Usuário não encontrado" });
  }

  if (foundUser.role !== "leader" && foundUser.role !== "admin") {
    return res.status(403).json({ error: "Sem permissão" });
  }

  const guild = guilds.find(g => g.id === foundUser.guildId);

  if (!guild) {
    return res.status(404).json({ error: "Guild não encontrada" });
  }

  return res.json(guild);
});

// adicionar hunted
app.post("/api/leader/watchlist/add", (req, res) => {
  const { user, player } = req.body;

  if (!user || !player) {
    return res.status(400).json({ error: "User e player são obrigatórios" });
  }

  const users = readJson(usersPath);
  const guilds = readJson(guildsPath);

  const foundUser = users.find(
    u => u.user.toLowerCase().trim() === String(user).toLowerCase().trim()
  );

  if (!foundUser) {
    return res.status(404).json({ error: "Usuário não encontrado" });
  }

  if (foundUser.role !== "leader" && foundUser.role !== "admin") {
    return res.status(403).json({ error: "Sem permissão" });
  }

  const guild = guilds.find(g => g.id === foundUser.guildId);

  if (!guild) {
    return res.status(404).json({ error: "Guild não encontrada" });
  }

  const cleanPlayer = String(player).trim();

  const exists = guild.watchList.some(
    p => p.toLowerCase().trim() === cleanPlayer.toLowerCase()
  );

  if (exists) {
    return res.status(400).json({ error: "Player já existe na lista" });
  }

  guild.watchList.push(cleanPlayer);
  writeJson(guildsPath, guilds);

  return res.json({ success: true, watchList: guild.watchList });
});

// remover hunted
app.post("/api/leader/watchlist/remove", (req, res) => {
  const { user, player } = req.body;

  if (!user || !player) {
    return res.status(400).json({ error: "User e player são obrigatórios" });
  }

  const users = readJson(usersPath);
  const guilds = readJson(guildsPath);

  const foundUser = users.find(
    u => u.user.toLowerCase().trim() === String(user).toLowerCase().trim()
  );

  if (!foundUser) {
    return res.status(404).json({ error: "Usuário não encontrado" });
  }

  if (foundUser.role !== "leader" && foundUser.role !== "admin") {
    return res.status(403).json({ error: "Sem permissão" });
  }

  const guild = guilds.find(g => g.id === foundUser.guildId);

  if (!guild) {
    return res.status(404).json({ error: "Guild não encontrada" });
  }

  guild.watchList = guild.watchList.filter(
    p => p.toLowerCase().trim() !== String(player).toLowerCase().trim()
  );

  writeJson(guildsPath, guilds);

  return res.json({ success: true, watchList: guild.watchList });
});

// online players
app.get("/api/online", async (req, res) => {
  const { world } = req.query;

  if (!world) {
    return res.status(400).json({ error: "World required" });
  }

  try {
    const response = await axios.get(`https://api.tibiadata.com/v4/world/${world}`, {
      timeout: 5000
    });

    const players = response.data?.world?.online_players?.map(p => p.name) || [];
    cache[world] = players;

    console.log(`[${new Date().toLocaleTimeString()}] OK: ${world} - ${players.length} players online`);

    return res.json(players);
  } catch (err) {
    console.log("ERRO API:", err.message);

    if (cache[world]) {
      console.log("Usando cache...");
      return res.json(cache[world]);
    }

    return res.status(500).json({ error: "API falhou e sem cache" });
  }
});
// poke
app.get("/api/leader/members", (req, res) => {
  const { user } = req.query;

  if (!user) {
    return res.status(400).json({ error: "User required" });
  }

  const users = readJson(usersPath);

  const foundUser = users.find(
    u => u.user.toLowerCase().trim() === String(user).toLowerCase().trim()
  );

  if (!foundUser) {
    return res.status(404).json({ error: "Usuário não encontrado" });
  }

  if (foundUser.role !== "leader" && foundUser.role !== "admin") {
    return res.status(403).json({ error: "Sem permissão" });
  }

  const members = users.filter(
    u => u.guildId === foundUser.guildId && u.active === true && u.role === "member"
  );

  return res.json(members.map(m => ({
    id: m.id,
    user: m.user,
    role: m.role
  })));
});
app.post("/api/pokes/send", (req, res) => {
  const { fromUser, toUser, message } = req.body;

  if (!fromUser || !toUser || !message) {
    return res.status(400).json({ error: "fromUser, toUser e message são obrigatórios" });
  }

  const users = readJson(usersPath);
  const pokes = readJson(pokesPath);

  const sender = users.find(
    u => u.user.toLowerCase().trim() === String(fromUser).toLowerCase().trim()
  );

  const receiver = users.find(
    u => u.user.toLowerCase().trim() === String(toUser).toLowerCase().trim()
  );

  if (!sender) {
    return res.status(404).json({ error: "Remetente não encontrado" });
  }

  if (!receiver) {
    return res.status(404).json({ error: "Destino não encontrado" });
  }

  if (!receiver.active) {
    return res.status(400).json({ error: "Usuário destino está inativo" });
  }

  if (sender.role !== "leader" && sender.role !== "admin") {
    return res.status(403).json({ error: "Sem permissão para enviar poke" });
  }

  if (sender.role !== "admin" && sender.guildId !== receiver.guildId) {
    return res.status(403).json({ error: "Você só pode enviar poke para membros da sua guild" });
  }

  const newPoke = {
    id: Date.now(),
    fromUser: sender.user,
    toUser: receiver.user,
    message: String(message).trim(),
    createdAt: new Date().toISOString(),
    delivered: false
  };

  pokes.push(newPoke);
  writeJson(pokesPath, pokes);

  return res.json({ success: true, poke: newPoke });
});
app.get("/api/pokes", (req, res) => {
  const { user } = req.query;

  if (!user) {
    return res.status(400).json({ error: "User required" });
  }

  const users = readJson(usersPath);
  const pokes = readJson(pokesPath);

  const foundUser = users.find(
    u => u.user.toLowerCase().trim() === String(user).toLowerCase().trim()
  );

  if (!foundUser) {
    return res.status(404).json({ error: "Usuário não encontrado" });
  }

  const pendingPokes = pokes.filter(
    p =>
      p.toUser.toLowerCase().trim() === foundUser.user.toLowerCase().trim() &&
      p.delivered === false
  );

  return res.json(pendingPokes);
});

app.post("/api/pokes/mark-delivered", (req, res) => {
  const { pokeId, user } = req.body;

  if (!pokeId || !user) {
    return res.status(400).json({ error: "pokeId e user são obrigatórios" });
  }

  const pokes = readJson(pokesPath);

  const poke = pokes.find(
    p =>
      p.id === Number(pokeId) &&
      p.toUser.toLowerCase().trim() === String(user).toLowerCase().trim()
  );

  if (!poke) {
    return res.status(404).json({ error: "Poke não encontrado" });
  }

  poke.delivered = true;
  poke.deliveredAt = new Date().toISOString();

  writeJson(pokesPath, pokes);

  return res.json({ success: true });
});


app.get("/", (req, res) => {
  res.redirect("/login.html");
});

app.get("/login.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/leader.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "leader.html"));
});
app.listen(PORT, () => {
  console.log(`Server rodando em http://localhost:${PORT}`);
});