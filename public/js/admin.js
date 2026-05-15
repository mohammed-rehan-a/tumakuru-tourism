let adminPassword = "";
let currentTab = "places";

// ── AUTH ──────────────────────────────────
async function login() {
  const pass = document.getElementById("adminPassword").value;
  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pass })
    });
    if (res.ok) {
      adminPassword = pass;
      localStorage.setItem("admin_password", pass);
      document.getElementById("loginOverlay").style.display = "none";
      document.getElementById("adminApp").style.display = "block";
      loadTabData();
    } else {
      document.getElementById("loginError").style.display = "block";
    }
  } catch (e) {
    alert("Connection error");
  }
}

function logout() {
  localStorage.removeItem("admin_password");
  location.reload();
}

// ── UI TABS ────────────────────────────────
function showTab(tab, btn) {
  currentTab = tab;
  document.querySelectorAll(".admin-tab").forEach(t => t.style.display = "none");
  document.getElementById(`tab-${tab}`).style.display = "block";
  document.querySelectorAll(".sidebar-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  loadTabData();
}

// ── DATA LOADING ───────────────────────────
async function loadTabData() {
  const headers = { "x-admin-password": adminPassword };
  
  if (currentTab === "places") {
    const data = await fetch("/api/places").then(r => r.json());
    renderTable("placesTableBody", data, ["id", "name", "category", "rating"], "places");
  } else if (currentTab === "foods") {
    const data = await fetch("/api/foods").then(r => r.json());
    renderTable("foodsTableBody", data, ["id", "name", "tag"], "foods");
  } else if (currentTab === "hotels") {
    const data = await fetch("/api/hotels").then(r => r.json());
    renderTable("hotelsTableBody", data, ["id", "name", "category"], "hotels");
  } else if (currentTab === "reviews") {
    const data = await fetch("/api/admin/reviews", { headers }).then(r => r.json());
    renderTable("reviewsTableBody", data, ["created_at", "reviewer_name", "rating", "comment"], "reviews");
  }
}

function renderTable(id, data, fields, type) {
  const tbody = document.getElementById(id);
  tbody.innerHTML = data.map(item => `
    <tr>
      ${fields.map(f => `<td>${item[f] || ""}</td>`).join("")}
      <td class="text-end">
        ${type !== 'reviews' ? `<button class="action-btn btn-edit me-1" onclick="editItem('${type}', ${item.id})"><i class="fas fa-edit"></i></button>` : ''}
        <button class="action-btn btn-delete" onclick="deleteItem('${type}', ${item.id})"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join("");
}

// ── CRUD OPERATIONS ────────────────────────
async function deleteItem(type, id) {
  if (!confirm("Are you sure you want to delete this item?")) return;
  const headers = { "x-admin-password": adminPassword };
  const url = type === 'reviews' ? `/api/reviews/${id}` : `/api/clean-url/${type}/${id}`; 
  // Wait, I should make sure the URL pattern is consistent.
  // In server.js I used /api/places/:id etc.
  const realUrl = type === 'reviews' ? `/api/reviews/${id}` : `/api/${type}/${id}`;

  try {
    const res = await fetch(realUrl, { method: "DELETE", headers });
    if (res.ok) {
      showToast("Deleted successfully");
      loadTabData();
    } else {
      showToast("Delete failed", false);
    }
  } catch (e) {
    showToast("Error occurred", false);
  }
}

// ── FORMS ──────────────────────────────────
const FORM_CONFIG = {
  places: [
    { name: "name", label: "Place Name", type: "text" },
    { name: "category", label: "Category (hill, temple, fort, lake, nature, culture, mosque, church)", type: "text" },
    { name: "badge", label: "Badge (e.g. Must Visit)", type: "text" },
    { name: "emoji", label: "Emoji", type: "text" },
    { name: "description", label: "Short Description", type: "text" },
    { name: "full_desc", label: "Full Description", type: "textarea" },
    { name: "distance", label: "Distance from City", type: "text" },
    { name: "timing", label: "Timing", type: "text" },
    { name: "entry_fee", label: "Entry Fee", type: "text" },
    { name: "tips", label: "Pro Tips", type: "text" },
    { name: "rating", label: "Initial Rating (1-5)", type: "number", step: "0.1" },
    { name: "bg_gradient", label: "Background Gradient", type: "text", placeholder: "linear-gradient(135deg,#2d5016,#4a7c29)" }
  ],
  foods: [
    { name: "name", label: "Food Name", type: "text" },
    { name: "emoji", label: "Emoji", type: "text" },
    { name: "description", label: "Description", type: "text" },
    { name: "tag", label: "Tag (e.g. Breakfast, Popular)", type: "text" },
    { name: "is_veg", label: "Vegetarian? (1 for Yes, 0 for No)", type: "number" }
  ],
  hotels: [
    { name: "name", label: "Hotel Name", type: "text" },
    { name: "category", label: "Category (Budget, Mid-range, Government)", type: "text" },
    { name: "price_range", label: "Price Range", type: "text" },
    { name: "address", label: "Address", type: "text" },
    { name: "phone", label: "Phone", type: "text" },
    { name: "rating", label: "Rating (1-5)", type: "number", step: "0.1" },
    { name: "description", label: "Short Description", type: "text" }
  ]
};

let currentModalType = "";
const modal = new bootstrap.Modal(document.getElementById('formModal'));

async function openForm(type, item = null) {
  currentModalType = type;
  document.getElementById("formModalTitle").textContent = (item ? "Edit " : "Add ") + type.slice(0, -1);
  document.getElementById("editId").value = item ? item.id : "";
  
  const fields = FORM_CONFIG[type];
  const container = document.getElementById("formFields");
  container.innerHTML = fields.map(f => `
    <div class="mb-3">
      <label class="form-label">${f.label}</label>
      ${f.type === 'textarea' 
        ? `<textarea class="form-control" name="${f.name}" rows="4">${item ? item[f.name] || "" : ""}</textarea>`
        : `<input type="${f.type}" class="form-control" name="${f.name}" step="${f.step || ''}" placeholder="${f.placeholder || ''}" value="${item ? item[f.name] || "" : ""}">`
      }
    </div>
  `).join("");
  
  modal.show();
}

async function editItem(type, id) {
  // Fetch single item data
  let data;
  if (type === 'places') data = await fetch(`/api/places/${id}`).then(r => r.json());
  else {
    // For foods and hotels, find in the list
    const list = await fetch(`/api/${type}`).then(r => r.json());
    data = list.find(i => i.id === id);
  }
  openForm(type, data);
}

document.getElementById("adminForm").onsubmit = async (e) => {
  e.preventDefault();
  const formData = new FormData(e.target);
  const body = {};
  formData.forEach((value, key) => {
    // Convert numbers
    if (key === 'rating' || key === 'is_veg') body[key] = parseFloat(value);
    else body[key] = value;
  });

  const id = document.getElementById("editId").value;
  const method = id ? "PUT" : "POST";
  const url = id ? `/api/${currentModalType}/${id}` : `/api/${currentModalType}`;
  const headers = { 
    "Content-Type": "application/json",
    "x-admin-password": adminPassword 
  };

  try {
    const res = await fetch(url, { method, headers, body: JSON.stringify(body) });
    if (res.ok) {
      showToast("Saved successfully");
      modal.hide();
      loadTabData();
    } else {
      showToast("Save failed", false);
    }
  } catch (e) {
    showToast("Error occurred", false);
  }
};

// ── UTILS ──────────────────────────────────
function showToast(msg, ok = true) {
  const el = document.getElementById("adminToast");
  const body = document.getElementById("toastMsg");
  body.textContent = (ok ? "✅ " : "❌ ") + msg;
  el.className = `toast align-items-center text-white border-0 ${ok ? 'bg-success' : 'bg-danger'}`;
  new bootstrap.Toast(el).show();
}

// Check for stored password
window.onload = () => {
  const stored = localStorage.getItem("admin_password");
  if (stored) {
    document.getElementById("adminPassword").value = stored;
    login();
  }
};
