// Part 1: Globals & Helpers

let currentUser = null;

function $(sel) { return document.querySelector(sel); }
function $all(sel) { return Array.from(document.querySelectorAll(sel)); }

function navigateTo(hash) { window.location.hash = hash; }

function setAuthState(isAuth, user = null) {
  currentUser = isAuth ? user : null;

  document.body.classList.toggle("authenticated", !!currentUser);
  document.body.classList.toggle("not-authenticated", !currentUser);

  const isAdmin = !!currentUser && currentUser.role === "Admin";
  document.body.classList.toggle("is-admin", isAdmin);

  $("#nav-username").textContent = currentUser ? `${currentUser.firstName}` : "User";
}

function requireAuth(route) {
  const protectedRoutes = ["#/profile", "#/requests", "#/accounts", "#/departments", "#/employees"];
  if (protectedRoutes.includes(route) && !currentUser) {
    navigateTo("#/login");
    return true;
  }
  return false;
}

function requireAdmin(route) {
  const adminRoutes = ["#/accounts", "#/departments", "#/employees"];
  if (adminRoutes.includes(route)) {
    if (!currentUser) { navigateTo("#/login"); return true; }
    if (currentUser.role !== "Admin") { navigateTo("#/profile"); return true; }
  }
  return false;
}

function showPage(pageId) {
  $all(".page").forEach(p => p.classList.remove("active"));
  const el = document.getElementById(pageId);
  if (el) el.classList.add("active");
}

// Part 2: Routing

async function handleRouting() {
  const hash = window.location.hash || "#/";
  if (!window.location.hash) navigateTo("#/");

  if (requireAuth(hash)) return;
  if (requireAdmin(hash)) return;

  switch (hash) {
    case "#/": showPage("home-page"); break;
    case "#/register": showPage("register-page"); $("#register-error").textContent = ""; break;
    case "#/login": showPage("login-page"); $("#login-error").textContent = ""; break;
    case "#/profile": showPage("profile-page"); renderProfile(); break;
    case "#/accounts": showPage("accounts-page"); await renderAccountsList(); break;
    case "#/departments": showPage("departments-page"); await renderDepartments(); break;
    case "#/employees": showPage("employees-page"); await renderEmployees(); break;
    case "#/requests": showPage("requests-page"); await renderRequests(); break;
    default: showPage("home-page");
  }
}

window.addEventListener("hashchange", handleRouting);


// Part 3: Auth API

async function apiFetch(url, options = {}) {
  const token = localStorage.getItem("auth_token");
  options.headers = options.headers || {};
  if (token) options.headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "API Error");
  return data;
}

// Init auth from token
async function initAuthFromToken() {
  const token = localStorage.getItem("auth_token");
  if (!token) return;
  try {
    const user = await apiFetch("/api/verify-token");
    setAuthState(true, user);
  } catch {
    localStorage.removeItem("auth_token");
  }
}

// Logout
$("#btn-logout").addEventListener("click", () => {
  localStorage.removeItem("auth_token");
  setAuthState(false);
  navigateTo("#/");
});

// Register
$("#register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("#register-error").textContent = "";

  const fd = new FormData(e.target);
  const firstName = (fd.get("firstName") || "").trim();
  const lastName  = (fd.get("lastName") || "").trim();
  const email     = (fd.get("email") || "").trim();
  const password  = (fd.get("password") || "").trim();

  try {
    const data = await apiFetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, lastName, email, password })
    });
    localStorage.setItem("auth_token", data.token);
    setAuthState(true, data.user);
    navigateTo("#/profile");
  } catch (err) {
    $("#register-error").textContent = err.message;
  }
});

// Login
$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("#login-error").textContent = "";

  const fd = new FormData(e.target);
  const email = (fd.get("email") || "").trim();
  const password = (fd.get("password") || "").trim();

  try {
    const data = await apiFetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    localStorage.setItem("auth_token", data.token);
    setAuthState(true, data.user);
    e.target.reset();
    navigateTo("#/profile");
  } catch (err) {
    $("#login-error").textContent = err.message;
  }
});

// Part 4: Profile

function renderProfile() {
  if (!currentUser) return;

  $("#profile-body").innerHTML = `
    <div class="d-flex align-items-center gap-3">  
      <!-- Profile Image Circle -->
      <div class="profile-img-container">
        <img 
          src="${currentUser.profile_pic}"
          alt="Profile Image"
          class="profile-img"
        />
      </div>

      <!-- User Info -->
      <div>
        <div class="fw-semibold">
          ${currentUser.firstName} ${currentUser.lastName}
        </div>
        <div>Email: ${currentUser.email}</div>
        <div>Role: ${currentUser.role}</div>
      </div>

    </div>
  `;
}

// Part 5: Admin - Accounts

async function renderAccountsList() {
  try {
    const accounts = await apiFetch("/api/accounts");
    const tbody = $("#accounts-tbody");
    tbody.innerHTML = "";

    for (const a of accounts) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${a.firstName} ${a.lastName}</td>
        <td>${a.email}</td>
        <td>${a.role}</td>
        <td>${a.verified ? "✔" : "—"}</td>
      `;
      tbody.appendChild(tr);
    }
  } catch (err) {
    alert("Failed to load accounts: " + err.message);
  }
}

// Part 6: Departments, Employees, Requests

async function renderDepartments() {
  try {
    const depts = await apiFetch("/api/departments");
    const tbody = $("#departments-tbody");
    tbody.innerHTML = "";
    for (const d of depts) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${d.name}</td><td>${d.description}</td>`;
      tbody.appendChild(tr);
    }
  } catch { /* ignore */ }
}

// =====================
// Part 7: Requests
// =====================

// Helper to determine badge class
function badgeClass(status) {
  if (status === "Approved") return "bg-success";
  if (status === "Rejected") return "bg-danger";
  return "bg-warning text-dark";
}

// Render requests table
async function renderRequests() {
  if (!currentUser) return;
  const tbody = $("#requests-tbody");
  tbody.innerHTML = "";

  try {
    // Fetch requests from the server for the logged-in user
    const myRequests = await apiFetch("/api/requests");

    if (myRequests.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" class="text-center">No requests yet.</td></tr>`;
      return;
    }

    for (const r of myRequests) {
      const itemsText = r.items.map(i => `${i.name} (x${i.qty})`).join(", ");
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${r.date}</td>
        <td>${r.type}</td>
        <td>${itemsText}</td>
        <td><span class="badge ${badgeClass(r.status)}">${r.status}</span></td>
      `;
      tbody.appendChild(tr);
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-danger">Failed to load requests: ${err.message}</td></tr>`;
  }
}

// Create request via API
async function createRequestAPI(type, items) {
  const token = localStorage.getItem("auth_token");
  if (!token) return alert("Not logged in");

  try {
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ type, items })
    });

    if (!res.ok) {
      const data = await res.json();
      return alert(data.error || "Failed to create request");
    }

    // Refresh the table after successful creation
    await renderRequests();
    alert("Request created successfully!");
  } catch (err) {
    alert("Error creating request: " + err.message);
  }
}

// Button handler to create a new request
$("#btn-new-request").addEventListener("click", async () => {
  if (!currentUser) return navigateTo("#/login");

  const type = prompt("Request type (Equipment, Leave, Resources):", "Equipment");
  if (!type) return;

  const itemName = prompt("Item name (required):");
  if (!itemName) return alert("At least one item is required.");

  const qtyStr = prompt("Quantity:", "1");
  const qty = Math.max(1, parseInt(qtyStr || "1", 10) || 1);

  await createRequestAPI(type, [{ name: itemName, qty }]);
});


async function renderAccountsList() {
  try {
    const accounts = await apiFetch("/api/accounts");
    const tbody = $("#accounts-tbody");
    tbody.innerHTML = "";

    for (const a of accounts) {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${a.firstName} ${a.lastName}</td>
        <td>${a.email}</td>
        <td>${a.role}</td>
        <td>${a.verified ? "✔" : "—"}</td>
        <td class="d-flex gap-1">
          <button class="btn btn-sm btn-primary btn-edit">Edit</button>
          <button class="btn btn-sm btn-warning btn-reset">Reset PW</button>
          <button class="btn btn-sm btn-danger btn-delete">Delete</button>
        </td>
      `;

      // Edit account
      tr.querySelector(".btn-edit").addEventListener("click", () => {
        $("#account-form-card").style.display = "block";
        $("#account-form-title").textContent = "Edit Account";

        const form = $("#account-form");
        form.mode.value = "edit";
        form.emailOriginal.value = a.email;
        form.firstName.value = a.firstName;
        form.lastName.value = a.lastName;
        form.email.value = a.email;
        form.password.value = ""; // blank for edit
        form.role.value = a.role;
        form.verified.checked = a.verified;
      });

      // Reset password
      tr.querySelector(".btn-reset").addEventListener("click", async () => {
        const newPassword = prompt(`Enter new password for ${a.email}:`);
        if (!newPassword) return;
        try {
          await apiFetch(`/api/accounts/${a.email}/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ newPassword })
          });
          alert("Password reset successfully!");
        } catch (err) {
          alert(err.message);
        }
      });

      // Delete account
      tr.querySelector(".btn-delete").addEventListener("click", async () => {
        if (!confirm(`Are you sure you want to delete ${a.email}?`)) return;
        try {
          await apiFetch(`/api/accounts/${a.email}`, { method: "DELETE" });
          alert("Account deleted");
          renderAccountsList();
        } catch (err) {
          alert(err.message);
        }
      });

      tbody.appendChild(tr);
    }
  } catch (err) {
    alert("Failed to load accounts: " + err.message);
  }
}

// Save form (Add/Edit)
$("#account-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;

  const payload = {
    firstName: form.firstName.value.trim(),
    lastName: form.lastName.value.trim(),
    email: form.email.value.trim(),
    password: form.password.value.trim(),
    role: form.role.value,
    verified: form.verified.checked
  };

  try {
    if (form.mode.value === "edit") {
      await apiFetch(`/api/accounts/${form.emailOriginal.value}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } else {
      await apiFetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    }

    form.reset();
    form.mode.value = "create";
    $("#account-form-card").style.display = "none";
    renderAccountsList();
  } catch (err) {
    $("#account-error").textContent = err.message;
  }
});

// Cancel button
$("#btn-cancel-account").addEventListener("click", () => {
  $("#account-form-card").style.display = "none";
  $("#account-form").reset();
  $("#account-form").mode.value = "create";
});

// Render employees table
async function renderEmployees() {
  const tbody = $("#employees-tbody");
  tbody.innerHTML = "";

  try {
    const employees = await apiFetch("/api/employees");
    for (const e of employees) {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${e.empId}</td>
        <td>${e.userEmail}</td>
        <td>${e.position}</td>
        <td>${dept}</td>
        <td>
          <button class="btn btn-sm btn-danger btn-delete-emp" data-id="${e.empId}">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    }

    // Attach delete handlers
    $all(".btn-delete-emp").forEach(btn => {
      btn.addEventListener("click", async () => {
        const empId = btn.dataset.id;
        if (!confirm(`Are you sure you want to delete employee ${empId}?`)) return;

        try {
          await fetch(`/api/employees/${empId}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${localStorage.getItem("auth_token")}` }
          });
          renderEmployees(); // refresh table
        } catch (err) {
          alert("Failed to delete employee");
        }
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5">Failed to load employees: ${err.message}</td></tr>`;
  }
}

// Show add form on button click
$("#btn-add-emp").addEventListener("click", () => {
  $("#emp-form-card").style.display = "block";
});

// Cancel form
$("#btn-cancel-emp").addEventListener("click", () => {
  $("#emp-form-card").style.display = "none";
});

// Submit add employee form
// Read department from select instead of input
$("#emp-form").addEventListener("submit", async e => {
  e.preventDefault();
  $("#emp-error").textContent = "";

  const fd = new FormData(e.target);
  const empId = fd.get("empId").trim();
  const userEmail = fd.get("userEmail").trim();
  const position = fd.get("position").trim();
  const deptId = fd.get("deptId"); // from select dropdown
  const hireDate = fd.get("hireDate");

  if (!deptId) return $("#emp-error").textContent = "Please select a department";

  try {
    await apiFetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ empId, userEmail, position, deptId, hireDate })
    });

    e.target.reset();
    $("#emp-form-card").style.display = "none";
    renderEmployees();
  } catch (err) {
    $("#emp-error").textContent = err.message;
  }
});

//RENDER EMPLOYEE LIST

let DEPARTMENTS = []; // global variable

async function fetchDepartments() {
  try {
    DEPARTMENTS = await apiFetch("/api/departments");
  } catch {
    DEPARTMENTS = [];
  }
}

async function renderEmployees() {
  const tbody = $("#employees-tbody");
  tbody.innerHTML = "";

  try {
    const employees = await apiFetch("/api/employees");

    for (const e of employees) {
      const deptName = DEPARTMENTS.find(d => d.id === e.deptId)?.name || e.deptId;

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${e.empId}</td>
        <td>${e.userEmail}</td>
        <td>${e.position}</td>
        <td>${deptName}</td>
        <td>
          <button class="btn btn-sm btn-danger btn-delete-emp" data-id="${e.empId}">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    }

    $all(".btn-delete-emp").forEach(btn => {
      btn.addEventListener("click", async () => {
        const empId = btn.dataset.id;
        if (!confirm(`Delete employee ${empId}?`)) return;
        try {
          await fetch(`/api/employees/${empId}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${localStorage.getItem("auth_token")}` }
          });
          renderEmployees();
        } catch (err) {
          alert("Failed to delete employee");
        }
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-danger">Failed to load employees: ${err.message}</td></tr>`;
  }
}

document.addEventListener("DOMContentLoaded", async () => {

  await initAuthFromToken();  

  await fetchDepartments();    

  await handleRouting();       

});