const SUPABASE_URL = "https://yzonqauwekfzsnmmiaej.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_tmMr4-TyBFrH4K09dGyZug_yTWWRmum";

const configured = !SUPABASE_URL.startsWith("ВСТАВЬТЕ_") && !SUPABASE_ANON_KEY.startsWith("ВСТАВЬТЕ_");
const db = configured && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const form = document.querySelector("#rsvp-form");
const formMessage = document.querySelector("#form-message");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.querySelector("#guest-name").value.trim();
  const attendance = new FormData(form).get("attendance");
  if (!name || !attendance) return;
  if (!db) {
    formMessage.textContent = "Сайт пока не подключён к базе данных. Организатору нужно настроить Supabase.";
    return;
  }
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "Отправляем…";
  const { error } = await db.from("rsvps").insert({ guest_name: name, attending: attendance === "yes" });
  button.disabled = false;
  button.textContent = "Отправить ответ";
  if (error) {
  console.error("Supabase RSVP error:", error);
  formMessage.textContent = `Ошибка: ${error.message}`;
} else {
    form.reset();
    formMessage.textContent = "Спасибо! Ваш ответ сохранён. Будем рады увидеться!";
  }
});

// Админка открывается по маленькой точке внизу справа или по адресу сайта/?admin=1
const panel = document.querySelector("#admin-panel");
const adminMessage = document.querySelector("#admin-message");
const results = document.querySelector("#admin-results");
const loginForm = document.querySelector("#admin-login");
function openAdmin(){ panel.hidden = false; }
document.querySelector("#admin-trigger").addEventListener("click", openAdmin);
document.querySelector("#close-admin").addEventListener("click", () => panel.hidden = true);
if (new URLSearchParams(location.search).has("admin")) openAdmin();

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!db) { adminMessage.textContent = "Сначала настройте Supabase в script.js."; return; }
  const email = document.querySelector("#admin-email").value.trim();
  const password = document.querySelector("#admin-password").value;
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) { adminMessage.textContent = "Не удалось войти. Проверьте почту и пароль."; return; }
  loginForm.hidden = true;
  results.hidden = false;
  await loadGuests();
});
async function loadGuests(){
  const { data, error } = await db.from("rsvps").select("id, guest_name, attending, created_at").order("created_at", {ascending:false});
  if (error) { adminMessage.textContent = "Не удалось загрузить ответы. Проверьте политики доступа Supabase."; return; }
  const yes = data.filter(x => x.attending).length;
  document.querySelector("#yes-count").textContent = yes;
  document.querySelector("#no-count").textContent = data.length - yes;
  const list = document.querySelector("#guest-list");
  list.replaceChildren();
  if (!data.length) { list.textContent = "Пока нет ответов."; return; }
  data.forEach(item => {
    const row = document.createElement("div"); row.className = "guest-row";
    const name = document.createElement("span"); name.textContent = item.guest_name;
    const status = document.createElement("small"); status.textContent = item.attending ? "Придёт" : "Не придёт";
    row.append(name, status); list.append(row);
  });
}
document.querySelector("#refresh-guests").addEventListener("click", loadGuests);
document.querySelector("#admin-logout").addEventListener("click", async () => {
  await db.auth.signOut(); results.hidden = true; loginForm.hidden = false; adminMessage.textContent = "Вы вышли из панели.";
});
