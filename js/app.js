const keys = {
  pets: "pp_pets",
  appointments: "pp_appointments",
  health: "pp_health",
  food: "pp_food",
};
const page = document.body.getAttribute("data-page");
let editingId = null;
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
function escapeText(value) {
  const el = document.createElement("span");
  el.textContent = value || "";
  return el.innerHTML;
}
function formatDate(value) {
  if (!value) return "";
  const parts = value.split("-");
  return parts.length === 3 ? parts.reverse().join(".") : value;
}
function showForm() {
  document.getElementById("form").hidden = false;
  document.getElementById("form").scrollIntoView({ behavior: "smooth" });
}
function displayValue(value) {
  const labels = {
    Qen: "Dog",
    Mace: "Cat",
    Zog: "Bird",
    Tjetër: "Other",
    Femër: "Female",
    Mashkull: "Male",
    "Nuk dihet": "Unknown",
    Vaksinë: "Vaccine",
    Kontroll: "Checkup",
    Medikament: "Medication",
    Peshë: "Weight",
  };
  return labels[value] || value;
}
function petName(id) {
  const pets = read(keys.pets);
  for (let i = 0; i < pets.length; i++) {
    if (pets[i].id === id) return pets[i].name;
  }
  return "Unknown pet";
}
function makeId() {
  let id;
  let exists;
  const groups = [keys.pets, keys.appointments, keys.health, keys.food];

  do {
    id = "PP-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
    exists = false;
    for (let i = 0; i < groups.length; i++) {
      const items = read(groups[i]);
      for (let j = 0; j < items.length; j++) {
        if (items[j].id === id) exists = true;
      }
    }
  } while (exists);

  return id;
}

function updatePetSelect() {
  const select = document.querySelector(".pet-select");
  if (!select) return;

  const pets = read(keys.pets);
  select.innerHTML = "";
  if (pets.length === 0) {
    select.innerHTML = '<option value="">Add a pet first</option>';
    return;
  }

  for (let i = 0; i < pets.length; i++) {
    const option = document.createElement("option");
    option.value = pets[i].id;
    option.textContent = pets[i].name;
    select.appendChild(option);
  }
}
function removeItem(type, id) {
  if (!confirm("Do you want to delete this record?")) return;
  if (type === "pets" && !confirm("This will also delete this pet’s records. Continue?")) return;

  const items = read(keys[type]);
  const remaining = [];
  for (let i = 0; i < items.length; i++) {
    if (items[i].id !== id) remaining.push(items[i]);
  }
  save(keys[type], remaining);

  if (type === "pets") {
    const groups = ["appointments", "health", "food"];
    for (let i = 0; i < groups.length; i++) {
      const records = read(keys[groups[i]]);
      const kept = [];
      for (let j = 0; j < records.length; j++) {
        if (records[j].pet !== id) kept.push(records[j]);
      }
      save(keys[groups[i]], kept);
    }
  }
  render();
}

function editItem(type, id) {
  const items = read(keys[type]);
  let item = null;
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === id) item = items[i];
  }
  if (!item) return;
  const form = document.getElementById("form");
  editingId = id;
  for (let i = 0; i < form.elements.length; i++) {
    const field = form.elements[i];
    if (field.name && item[field.name] !== undefined) field.value = item[field.name];
  }
  showForm();
}

function render() {
  const list = document.getElementById("list");
  updatePetSelect();
  if (page === "pets.html") {
    const pets = read(keys.pets);
    let html = '<div class="pet-cards">';
    for (let i = 0; i < pets.length; i++) {
      const pet = pets[i];
      let details = "";
      if (pet.birth) details += "Date of birth: " + formatDate(pet.birth) + "<br>";
      if (pet.weight) details += "Weight: " + escapeText(pet.weight) + " kg<br>";
      let breed = "";
      if (pet.breed) breed = " · " + escapeText(pet.breed);
      html += `<article class="card">
        <span class="pet-id">${escapeText(pet.id)}</span>
        <h2>${escapeText(pet.name)}</h2>
        <p>${escapeText(displayValue(pet.species))}${breed}</p>
        <p>${details}Sex: ${escapeText(displayValue(pet.gender))}</p>
        <a class="button" href="passport.html?id=${encodeURIComponent(pet.id)}">View passport</a>
        <button class="secondary" onclick="editItem('pets','${pet.id}')">Edit</button>
        <button class="delete" onclick="removeItem('pets','${pet.id}')">Delete</button>
      </article>`;
    }
    html += "</div>";
    if (pets.length === 0) html = '<div class="panel empty">You have not added any pets yet.</div>';
    list.innerHTML = html;
  }

  const types = { "appointments.html": "appointments", "health.html": "health", "food.html": "food" };
  const type = types[page];
  if (type) {
    const items = read(keys[type]);
    let html = '<div class="panel"><h2>Records</h2>';
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      let nextDate = "";
      let note = "";
      if (item.next) nextDate = " · Next date: " + formatDate(item.next);
      if (item.note) note = "<small>" + escapeText(item.note) + "</small>";
      html += `<article class="row">
        <div>
      <strong>${escapeText(item.title)}</strong>
          <small>${escapeText(petName(item.pet))} · ${formatDate(item.date)} ${escapeText(item.time || "")}</small>
          <small>${escapeText(displayValue(item.category || item.place || item.amount || ""))}${nextDate}</small>${note}</div>
        <div class="row-actions">
      <button class="secondary" onclick="editItem('${type}','${item.id}')">Edit</button>
        <button class="delete" onclick="removeItem('${type}','${item.id}')">Delete</button>
      </div>
      </article>`;
    }
    html += "</div>";
    if (items.length === 0) html = '<div class="panel empty">No records yet. Add your first one above.</div>';
    list.innerHTML = html;
  }
  if (page === "dashboard.html") renderDashboard();
  if (page === "passport.html") renderPassport();
}
function renderDashboard() {
  const pets = read(keys.pets),
    appointments = read(keys.appointments),
    health = read(keys.health),
    food = read(keys.food);
  const today = new Date().toLocaleDateString("en-CA");
  const upcoming = [];
  let vaccineCount = 0;
  for (let i = 0; i < appointments.length; i++) {
    if (appointments[i].date >= today) upcoming.push(appointments[i]);
  }
  upcoming.sort(function (a, b) { return a.date.localeCompare(b.date); });
  const upcomingCount = upcoming.length;
  let upcomingHtml = "<p>You have no upcoming appointments.</p>";
  if (upcoming.length > 0) {
    upcomingHtml = "";
    for (let i = 0; i < upcoming.length && i < 3; i++) {
      const appointment = upcoming[i];
      upcomingHtml += `<div class="row">
      <div>
      <strong>${escapeText(appointment.title)}</strong>
      <small>${escapeText(petName(appointment.pet))} · ${escapeText(appointment.place)}</small>
      </div>
      <span class="tag">${formatDate(appointment.date)}</span>
      </div>`;
    }
  }
  for (let i = 0; i < health.length; i++) {
    if (health[i].category === "Vaksinë") vaccineCount++;
  }
  const name = pets.length ? escapeText(pets[0].name) : "friend";
  document.getElementById("dashboard").innerHTML =
    `<div class="heading">
      <div>
      <span class="eyebrow">Welcome home</span>
      <h1>Hello, ${name}!</h1>
      <p>Everyday care starts here.</p>
      </div>
      <a class="button" href="pets.html">+ Add pet</a>
      </div>
      <div class="hero">
      <div class="hero-copy">
      <span class="eyebrow">Your pet on PetPassport</span>
      <h2>${pets.length ? escapeText(pets[0].name) : "Your pet"}</h2>
      <p>${pets.length ? escapeText(displayValue(pets[0].species)) + (pets[0].breed ? " · " + escapeText(pets[0].breed) : "") : "Add your pet to create their passport."}</p>
      <a class="button" href="${pets.length ? "passport.html?id=" + encodeURIComponent(pets[0].id) : "pets.html"}">${pets.length ? "View profile" : "Add pet"}</a>
      </div>
      <img class="hero-dog" src="assets/images/dog-transparent.png" alt="Golden retriever dog">
      </div>
      <div class="quick">
      <a href="appointments.html">
      <span class="quick-icon">
      <img src="assets/icons/calendar.svg" alt="">
      </span>Appointments</a>
      <a href="health.html">
      <span class="quick-icon">
      <img src="assets/icons/health.svg" alt="">
      </span>Health</a>
      <a href="food.html">
      <span class="quick-icon">
      <img src="assets/icons/food.svg" alt="">
      </span>Food</a>
      <a href="pets.html">
      <span class="quick-icon">
      <img src="assets/icons/passport.svg" alt="">
      </span>Passports</a>
      </div>
      <div class="stats">
      <div class="stat">Pets registered<strong>${pets.length}</strong>
      </div>
      <div class="stat">Upcoming appointments<strong>${upcomingCount}</strong>
      </div>
      <div class="stat">Health records<strong>${health.length}</strong>
      </div>
      <div class="stat">Meals recorded<strong>${food.length}</strong>
      </div>
      </div>
      <div class="columns">
      <section class="panel">
      <div class="panel-head">
      <h2>Upcoming appointments</h2>
      <a href="appointments.html">View all</a>
      </div>${upcomingHtml}</section>
      <section class="panel">
      <div class="panel-head">
      <h2>Care overview</h2>
      <a href="health.html">View all</a>
      </div>
      <div class="row">
      <strong>Vaccines recorded</strong>
      <span class="tag">${vaccineCount}</span>
      </div>
      <div class="row">
      <strong>Meals recorded</strong>
      <span class="tag">${food.length}</span>
      </div>
      </section>
      </div>`;
}
function countPetRecords(key, id) {
  const items = read(key);
  let count = 0;
  for (let i = 0; i < items.length; i++) {
    if (items[i].pet === id) count++;
  }
  return count;
}

function renderPassport() {
  const id = new URLSearchParams(window.location.search).get("id");
  const pets = read(keys.pets);
  let pet = null;
  for (let i = 0; i < pets.length; i++) {
    if (pets[i].id === id) pet = pets[i];
  }
  const container = document.getElementById("passport");
  if (!pet) {
    container.innerHTML =
      '<div class="panel empty">This pet was not found. <a href="pets.html">Back to pets</a></div>';
    return;
  }
  const records = countPetRecords(keys.health, id);
  const appointments = countPetRecords(keys.appointments, id);
  const meals = countPetRecords(keys.food, id);
  container.innerHTML = `<a href="pets.html">← My Pets</a>
      <div class="heading passport-heading">
      <div>
      <span class="eyebrow">Pet Passport</span>
      <h1>${escapeText(pet.name)}</h1>
      <p>${escapeText(displayValue(pet.species))} ${pet.breed ? " · " + escapeText(pet.breed) : ""}</p>
      </div>
      <span class="pet-id">${escapeText(pet.id)}</span>
      </div>
      <div class="columns">
      <section class="panel">
      <h2>Profile details</h2>
      <div class="row">
      <strong>Date of birth</strong>
      <span>${formatDate(pet.birth) || "Not provided"}</span>
      </div>
      <div class="row">
      <strong>Sex</strong>
      <span>${escapeText(displayValue(pet.gender))}</span>
      </div>
      <div class="row">
      <strong>Weight</strong>
      <span>${pet.weight ? escapeText(pet.weight) + " kg" : "Not provided"}</span>
      </div>
      <div class="row">
      <strong>Color</strong>
      <span>${escapeText(pet.color) || "Not provided"}</span>
      </div>
      <div class="row">
      <strong>Notes</strong>
      <span>${escapeText(pet.notes) || "No notes"}</span>
      </div>
      </section>
      <section class="panel">
      <h2>Care at a glance</h2>
      <div class="row">
      <strong>Health records</strong>
      <span class="tag">${records}</span>
      </div>
      <div class="row">
      <strong>Appointments</strong>
      <span class="tag">${appointments}</span>
      </div>
      <div class="row">
      <strong>Meals</strong>
      <span class="tag">${meals}</span>
      </div>
      <p>View and add details on the care pages.</p>
      <a class="button" href="health.html">Go to Health</a>
      </section>
      </div>`;
}
const form = document.getElementById("form");
if (form)
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const data = {};
    for (const field of form.elements) {
      if (field.name) {
        data[field.name] = field.value;
      }
    }

    let type = "food";
    if (page === "pets.html") {
      type = "pets";
    } else if (page === "appointments.html") {
      type = "appointments";
    } else if (page === "health.html") {
      type = "health";
    }
    data.id = editingId || makeId();
    const items = read(keys[type]);
    let index = -1;
    for (let i = 0; i < items.length; i++) {
      if (items[i].id === data.id) {
        index = i;
        break;
      }
    }
    if (index >= 0) {
      items[index] = data;
    } else {
      items.push(data);
    }
    try {
      save(keys[type], items);
      form.reset();
      form.hidden = true;
      editingId = null;
      render();
    } catch {
      alert("The data could not be saved. Check your browser storage.");
    }
  });
const auth = document.getElementById("auth-form");
if (auth) {
  document
    .getElementById("show-password")
    .addEventListener("change", function (event) {
      auth.elements.password.type = event.target.checked ? "text" : "password";
    });
  auth.addEventListener("submit", function (event) {
    event.preventDefault();
    alert(
      page === "login.html"
        ? "Sign-in is currently unavailable."
        : "Registration is currently unavailable.",
    );
  });
}
render();
