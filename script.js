const $ = s => document.querySelector(s);
const sciences = {
  it: ["IT", "Программирование, данные и искусственный интеллект.", "машинное обучение, кибербезопасность, базы данных"],
  chemistry: ["Химия", "Вещества, реакции и новые материалы.", "катализ, органический синтез, полимеры"],
  physics: ["Физика", "От элементарных частиц до космоса.", "фотоника, квантовые технологии, астрофизика"],
  biology: ["Биология", "Живые системы: от клетки до экосистем.", "геномика, нейробиология, экология"],
  math: ["Математика", "Теория и модели для всех наук.", "алгебра, статистика, моделирование"]
};
const people = [
  ["Елена Ким", "it", "машинное обучение"],
  ["Игорь Белов", "chemistry", "катализ"],
  ["Марат Сафин", "physics", "фотоника"],
  ["Анна Орлова", "biology", "геномика растений"],
  ["Дарья Лис", "math", "статистика"]
];

const load = (key, def) => { try { return JSON.parse(localStorage.getItem(key)) ?? def; } catch { return def; } };
const save = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch { return false; } };

let users = load("accounts", []);
let current = users.find(u => u.login === load("session", null));
let mode = "login";
const followed = new Set(load("followed", []));

const sectionId = () => sciences.hasOwnProperty(location.hash.slice(1)) ? location.hash.slice(1) : "it";
let section = sectionId();

for (const [id, [title]] of Object.entries(sciences)) {
  $("[name=area]").add(new Option(title, id));
  const tab = document.createElement("a");
  tab.href = "#" + id;
  tab.textContent = title;
  $("#tabs").append(tab);
}

function renderPeople() {
  const [title, text, topics] = sciences[section];
  $("#sciTitle").textContent = current?.area === section ? `${title} — ваш раздел` : title;
  $("#sciText").textContent = text;
  $("#sciTopics").textContent = topics;
  [...$("#tabs").children].forEach(t => t.classList.toggle("active", t.hash === "#" + section));
  const q = $("#search").value.trim().toLowerCase();
  const all = people.concat(users.map(u => [u.name, u.area, "новый участник"]));
  const found = all.filter(p => p[1] === section && (p[0] + " " + p[2]).toLowerCase().includes(q));
  $("#list").replaceChildren(...found.map(([name, , topic]) => {
    const li = document.createElement("li");
    const info = document.createElement("div");
    const b = document.createElement("b");
    const small = document.createElement("small");
    b.textContent = name;
    small.textContent = topic;
    info.append(b, small);
    const btn = document.createElement("button");
    btn.textContent = current && followed.has(name) ? "Вы подписаны" : "Подписаться";
    btn.onclick = () => {
      if (!current) return openAuth("register");
      followed.has(name) ? followed.delete(name) : followed.add(name);
      save("followed", [...followed]);
      renderPeople();
    };
    li.append(info, btn);
    return li;
  }));
  if (!found.length) $("#list").textContent = "Никого не нашлось. Измените запрос.";
}

function renderUser() {
  $("#guest").hidden = !!current;
  $("#user").hidden = !current;
  document.querySelector(".hero button").hidden = !!current;
  if (current) $("#profileBtn").textContent = current.name;
  renderPeople();
}

function openAuth(m) {
  mode = m;
  const reg = m === "register";
  $("#form").reset();
  $("#error").textContent = "";
  $("#formTitle").textContent = reg ? "Регистрация" : "Вход";
  $("#submit").textContent = reg ? "Зарегистрироваться" : "Войти";
  $("#switch").textContent = reg ? "Уже есть аккаунт? Войти" : "Нет аккаунта? Регистрация";
  document.querySelectorAll(".reg").forEach(el => el.hidden = !reg);
  $("[name=name]").required = reg;
  if (!$("#auth").open) $("#auth").showModal();
}

async function hash(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, "0")).join("");
}

$("#form").onsubmit = async e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const login = d.login.trim().toLowerCase();
  const password = await hash(login + d.password);
  let user = users.find(u => u.login === login);
  if (mode === "register") {
    if (user) return $("#error").textContent = "Этот логин занят. Выберите другой.";
    if (!d.name.trim()) return $("#error").textContent = "Введите ФИО.";
    user = { login, password, name: d.name.trim(), area: d.area };
    users.push(user);
    if (!save("accounts", users)) return $("#error").textContent = "Браузер не даёт сохранить данные.";
  } else if (!user || user.password !== password) {
    return $("#error").textContent = "Неверный логин или пароль.";
  }
  current = user;
  save("session", login);
  $("#auth").close();
  renderUser();
  goTo(user.area);
};

document.querySelectorAll("[data-open]").forEach(b => b.onclick = () => openAuth(b.dataset.open));
$("#switch").onclick = () => openAuth(mode === "login" ? "register" : "login");
$("#close").onclick = () => $("#auth").close();
$("#logout").onclick = () => { current = null; save("session", null); renderUser(); };
$("#profileBtn").onclick = () => alert(`${current.name}\n${sciences[current.area][0]}\n${current.login}`);
function goTo(id) {
  section = id;
  history.replaceState(null, "", "#" + id);
  $("#search").value = "";
  renderPeople();
  $("#people").scrollIntoView();
}

window.onhashchange = () => {
  if (!sciences.hasOwnProperty(location.hash.slice(1))) return;
  goTo(sectionId());
};
$("#search").oninput = renderPeople;
renderUser();
if (current) goTo(current.area);
