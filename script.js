// ===========================
// FIREBASE CONFIG
// ===========================
// ⚠️ Reemplaza con tu configuración de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyAM3MZ2Bw0AWnTKNpX3PBbfOkcscXDu4yA",
  authDomain: "earnflow-3081-rcl.firebaseapp.com",
  projectId: "earnflow-3081-rcl",
  storageBucket: "earnflow-3081-rcl.firebasestorage.app",
  messagingSenderId: "1033850640627",
  appId: "1:1033850640627:web:f71c783761b95bd198bf86",
  measurementId: "G-M4X6JNLKG8"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const googleProvider = new firebase.auth.GoogleAuthProvider();

// ===========================
// STATE
// ===========================
let currentUser = null;
let currentProfile = null;
let currentPage = "loading";
let isLoginMode = true;
let completedTaskIds = new Set();

// ===========================
// LEVELS
// ===========================
const levels = [
  { name: "Novato", minBalance: 0, icon: "🌱", color: "text-muted" },
  { name: "Aprendiz", minBalance: 1, icon: "⚡", color: "text-warning" },
  { name: "Trabajador", minBalance: 5, icon: "🔥", color: "text-accent" },
  { name: "Experto", minBalance: 15, icon: "💎", color: "text-primary" },
  { name: "Maestro", minBalance: 50, icon: "👑", color: "text-warning" },
  { name: "Leyenda", minBalance: 100, icon: "🏆", color: "text-primary" },
];

function getUserLevel(totalEarned) {
  let current = levels[0];
  for (const lvl of levels) {
    if (totalEarned >= lvl.minBalance) current = lvl;
  }
  return current;
}

function getNextLevel(totalEarned) {
  for (const lvl of levels) {
    if (totalEarned < lvl.minBalance) return lvl;
  }
  return null;
}

function getLevelProgress(totalEarned) {
  const current = getUserLevel(totalEarned);
  const next = getNextLevel(totalEarned);
  if (!next) return 100;
  const range = next.minBalance - current.minBalance;
  const progress = totalEarned - current.minBalance;
  return Math.min(100, Math.round((progress / range) * 100));
}

function renderLevelBadge(container, totalEarned) {
  const level = getUserLevel(totalEarned);
  const next = getNextLevel(totalEarned);
  const progress = getLevelProgress(totalEarned);
  container.innerHTML = `
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span style="font-size:1.5rem;">${level.icon}</span>
        <div>
          <p class="font-bold text-sm ${level.color}">${level.name}</p>
          <p class="text-muted text-xs">Nivel actual</p>
        </div>
      </div>
      ${next ? `<div style="text-align:right;">
        <p class="text-xs text-muted">Siguiente: ${next.icon} ${next.name}</p>
        <p class="text-xs text-muted">$${next.minBalance.toFixed(2)} necesarios</p>
      </div>` : ''}
    </div>
    <div class="progress-bar"><div class="progress-fill" style="width:${progress}%"></div></div>
    <p class="text-muted text-xxs mt-2" style="text-align:right;">${progress}%</p>
  `;
}

// ===========================
// TASKS
// ===========================
const tasks = [
  { id: "1", title: "Ver un anuncio", description: "Mira un anuncio por 15 segundos", reward: 0.05, type: "ad", category: "Anuncios" },
  { id: "2", title: "Completar encuesta", description: "Responde 5 preguntas rápidas", reward: 0.25, type: "task", category: "Encuestas" },
  { id: "3", title: "Compartir la app", description: "Comparte con un amigo", reward: 0.10, type: "share", category: "Social" },
  { id: "4", title: "Ver video promocional", description: "Mira un video completo", reward: 0.15, type: "ad", category: "Anuncios" },
  { id: "5", title: "Check-in diario", description: "Entra cada día y gana", reward: 0.05, type: "task", category: "Diario" },
  { id: "6", title: "Invitar un amigo", description: "Tu amigo se registra y ambos ganan", reward: 0.50, type: "share", category: "Referidos" },
  { id: "7", title: "Dejar una reseña", description: "Escribe una reseña de la app", reward: 0.20, type: "social", category: "Social" },
  { id: "8", title: "Dar like en redes", description: "Dale like a nuestra página", reward: 0.05, type: "social", category: "Social" },
  { id: "9", title: "Completar perfil", description: "Agrega toda tu información", reward: 0.15, type: "task", category: "Perfil" },
  { id: "10", title: "Descargar app partner", description: "Instala una app asociada", reward: 0.30, type: "task", category: "Descargas" },
  { id: "11", title: "Activar notificaciones", description: "Permite recibir notificaciones", reward: 0.10, type: "task", category: "Config" },
  { id: "12", title: "Ver 5 anuncios seguidos", description: "Maratón de anuncios", reward: 0.35, type: "ad", category: "Anuncios" },
];

let selectedCategory = "Todas";

// ===========================
// TOAST
// ===========================
function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ===========================
// NAVIGATION
// ===========================
function showPage(pageId) {
  document.querySelectorAll('[id^="page-"]').forEach(p => p.classList.add("hidden"));
  const page = document.getElementById("page-" + pageId);
  if (page) page.classList.remove("hidden");

  const nav = document.getElementById("bottom-nav");
  const showNav = ["dashboard", "tasks", "withdrawals", "history", "admin"].includes(pageId);
  nav.classList.toggle("hidden", !showNav);

  currentPage = pageId;
  renderBottomNav();
}

function navigate(pageId) {
  showPage(pageId);
  if (pageId === "dashboard") renderDashboard();
  else if (pageId === "tasks") renderTasks();
  else if (pageId === "withdrawals") renderWithdrawals();
  else if (pageId === "history") renderHistory();
  else if (pageId === "admin") renderAdmin();
}

// ===========================
// BOTTOM NAV
// ===========================
function renderBottomNav() {
  const inner = document.getElementById("nav-inner");
  const items = [
    { page: "dashboard", label: "Inicio", icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>' },
    { page: "tasks", label: "Tareas", icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V10z"/><polyline points="12 2 12 10 20 10"/></svg>' },
    { page: "withdrawals", label: "Retiros", icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>' },
    { page: "history", label: "Historial", icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' },
  ];

  if (currentProfile && currentProfile.isAdmin) {
    items.push({ page: "admin", label: "Admin", icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>' });
  }

  items.push({ page: "logout", label: "Salir", icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>' });

  inner.innerHTML = items.map(item => `
    <button class="nav-btn ${currentPage === item.page ? 'active' : ''} ${item.page === 'logout' ? '' : ''}" 
            onclick="${item.page === 'logout' ? 'handleLogout()' : `navigate('${item.page}')`}"
            ${item.page === 'logout' ? 'style="color:var(--destructive)"' : ''}>
      ${item.icon}
      <span>${item.label}</span>
    </button>
  `).join('');
}

// ===========================
// AUTH
// ===========================
function setupAuth() {
  const form = document.getElementById("auth-form");
  const toggleBtn = document.getElementById("auth-toggle-btn");
  const googleBtn = document.getElementById("google-btn");

  toggleBtn.addEventListener("click", () => {
    isLoginMode = !isLoginMode;
    document.getElementById("name-group").classList.toggle("hidden", isLoginMode);
    document.getElementById("auth-subtitle").textContent = isLoginMode ? "Inicia sesión en tu cuenta" : "Crea tu cuenta gratis";
    document.getElementById("auth-submit-btn").textContent = isLoginMode ? "Iniciar Sesión" : "Registrarse";
    document.getElementById("auth-toggle-text").textContent = isLoginMode ? "¿No tienes cuenta?" : "¿Ya tienes cuenta?";
    toggleBtn.textContent = isLoginMode ? "Regístrate" : "Inicia sesión";
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("auth-email").value;
    const password = document.getElementById("auth-password").value;
    const name = document.getElementById("auth-name").value;
    const btn = document.getElementById("auth-submit-btn");
    btn.disabled = true;
    btn.textContent = "Cargando...";
    try {
      if (isLoginMode) {
        await auth.signInWithEmailAndPassword(email, password);
      } else {
        const cred = await auth.createUserWithEmailAndPassword(email, password);
        await getOrCreateProfile(cred.user, name);
      }
    } catch (err) {
      showToast(err.message, "error");
      btn.disabled = false;
      btn.textContent = isLoginMode ? "Iniciar Sesión" : "Registrarse";
    }
  });

  googleBtn.addEventListener("click", async () => {
    try {
      await auth.signInWithPopup(googleProvider);
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

async function getOrCreateProfile(user, name) {
  const ref = db.collection("users").doc(user.uid);
  const snap = await ref.get();
  if (snap.exists) return snap.data();
  const profile = {
    uid: user.uid,
    email: user.email || "",
    displayName: name || user.displayName || "Usuario",
    balance: 0,
    totalEarned: 0,
    isAdmin: false,
    createdAt: new Date().toISOString(),
  };
  await ref.set(profile);
  return profile;
}

async function refreshProfile() {
  if (!currentUser) return;
  const snap = await db.collection("users").doc(currentUser.uid).get();
  if (snap.exists) currentProfile = snap.data();
}

function handleLogout() {
  auth.signOut();
}

// ===========================
// AUTH STATE LISTENER
// ===========================
auth.onAuthStateChanged(async (user) => {
  currentUser = user;
  if (user) {
    currentProfile = await getOrCreateProfile(user);
    navigate("dashboard");
  } else {
    currentProfile = null;
    completedTaskIds = new Set();
    showPage("auth");
  }
});

// ===========================
// DASHBOARD
// ===========================
function renderDashboard() {
  if (!currentProfile) return;
  document.getElementById("dash-name").textContent = currentProfile.displayName + " 👋";
  document.getElementById("dash-balance").textContent = "$" + currentProfile.balance.toFixed(2);
  renderLevelBadge(document.getElementById("dash-level"), currentProfile.totalEarned || 0);
}

// ===========================
// TASKS PAGE
// ===========================
function renderTasks() {
  renderLevelBadge(document.getElementById("tasks-level"), currentProfile?.totalEarned || 0);

  const categories = ["Todas", ...new Set(tasks.map(t => t.category))];
  const catContainer = document.getElementById("task-categories");
  catContainer.innerHTML = categories.map(cat => `
    <button class="cat-btn ${selectedCategory === cat ? 'active' : ''}" onclick="selectCategory('${cat}')">${cat}</button>
  `).join('');

  const filtered = selectedCategory === "Todas" ? tasks : tasks.filter(t => t.category === selectedCategory);
  const listEl = document.getElementById("task-list");
  listEl.innerHTML = filtered.map(task => {
    const done = completedTaskIds.has(task.id);
    return `
      <button class="task-card glass-card ${done ? 'done' : ''}" onclick="completeTask('${task.id}')" ${done ? 'disabled' : ''}>
        <div class="task-icon-box ${done ? 'completed' : ''}">
          ${done ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
            : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--muted-fg)" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>'}
        </div>
        <div class="task-info">
          <p>${task.title}</p>
          <p>${task.description}</p>
        </div>
        <span class="task-reward">+$${task.reward.toFixed(2)}</span>
      </button>
    `;
  }).join('');
}

function selectCategory(cat) {
  selectedCategory = cat;
  renderTasks();
}

async function completeTask(taskId) {
  if (!currentProfile || completedTaskIds.has(taskId)) return;
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  // Disable the button and show loading
  const buttons = document.querySelectorAll('.task-card');
  buttons.forEach(b => b.disabled = true);

  // Simulate 2s delay
  await new Promise(r => setTimeout(r, 2000));

  try {
    const userRef = db.collection("users").doc(currentProfile.uid);
    await userRef.update({
      balance: firebase.firestore.FieldValue.increment(task.reward),
      totalEarned: firebase.firestore.FieldValue.increment(task.reward),
    });

    await db.collection("transactions").add({
      userId: currentProfile.uid,
      type: "earning",
      amount: task.reward,
      description: task.title,
      createdAt: new Date().toISOString(),
    });

    completedTaskIds.add(taskId);
    await refreshProfile();
    showToast(`¡Completado! Ganaste $${task.reward.toFixed(2)}`);
    renderTasks();
  } catch (err) {
    showToast(err.message, "error");
  }

  buttons.forEach(b => b.disabled = false);
}

// ===========================
// WITHDRAWALS PAGE
// ===========================
function renderWithdrawals() {
  if (!currentProfile) return;
  document.getElementById("wd-balance").textContent = "$" + currentProfile.balance.toFixed(2);
  loadWithdrawals();
}

async function loadWithdrawals() {
  if (!currentProfile) return;
  try {
    const snap = await db.collection("withdrawals")
      .where("userId", "==", currentProfile.uid)
      .orderBy("createdAt", "desc")
      .get();

    const list = document.getElementById("wd-list");
    if (snap.empty) {
      list.innerHTML = '<div class="glass-card p-4 text-center text-sm text-muted">No hay retiros aún</div>';
      return;
    }

    const methodLabels = { tigo: "Tigo Money", bank: "Banco", qr: "QR/Billetera" };
    const statusLabels = { pending: "Pendiente", approved: "Aprobado", rejected: "Rechazado" };
    const statusColors = { pending: "text-warning", approved: "text-primary", rejected: "text-destructive" };

    list.innerHTML = snap.docs.map(d => {
      const w = d.data();
      return `
        <div class="glass-card p-4 space-y-sm">
          <div class="flex items-center justify-between">
            <div>
              <p class="font-bold text-sm">$${w.amount.toFixed(2)}</p>
              <p class="text-xs text-muted">${methodLabels[w.method] || w.method} • ${w.details}</p>
            </div>
            <span class="text-xs ${statusColors[w.status]}">${statusLabels[w.status]}</span>
          </div>
          <p class="text-xs text-muted">${new Date(w.createdAt).toLocaleString()}</p>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error(err);
  }
}

function setupWithdrawalForm() {
  document.getElementById("withdrawal-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentProfile) return;
    const amount = parseFloat(document.getElementById("wd-amount").value);
    const method = document.getElementById("wd-method").value;
    const details = document.getElementById("wd-details").value;

    if (isNaN(amount) || amount <= 0) { showToast("Monto inválido", "error"); return; }
    if (amount > currentProfile.balance) { showToast("Saldo insuficiente", "error"); return; }
    if (!method) { showToast("Selecciona un método", "error"); return; }

    const btn = document.getElementById("wd-submit-btn");
    btn.disabled = true;
    btn.textContent = "Enviando...";

    try {
      await db.collection("withdrawals").add({
        userId: currentProfile.uid,
        userEmail: currentProfile.email,
        userName: currentProfile.displayName,
        amount,
        method,
        details,
        status: "pending",
        createdAt: new Date().toISOString(),
      });
      showToast("Solicitud de retiro enviada");
      document.getElementById("wd-amount").value = "";
      document.getElementById("wd-method").value = "";
      document.getElementById("wd-details").value = "";
      loadWithdrawals();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Solicitar Retiro";
    }
  });
}

// ===========================
// HISTORY PAGE
// ===========================
let historyFilter = "all";

async function renderHistory() {
  if (!currentProfile) return;

  const filtersEl = document.getElementById("history-filters");
  filtersEl.innerHTML = ["all", "earning", "withdrawal"].map(f => {
    const labels = { all: "Todo", earning: "Ganancias", withdrawal: "Retiros" };
    return `<button class="cat-btn ${historyFilter === f ? 'active' : ''}" onclick="setHistoryFilter('${f}')">${labels[f]}</button>`;
  }).join('');

  const listEl = document.getElementById("history-list");
  listEl.innerHTML = '<div class="text-center py-10 text-sm text-muted">Cargando...</div>';

  try {
    // Load earnings
    const eSnap = await db.collection("transactions")
      .where("userId", "==", currentProfile.uid)
      .orderBy("createdAt", "desc")
      .get();
    const txns = eSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Load withdrawals
    const wSnap = await db.collection("withdrawals")
      .where("userId", "==", currentProfile.uid)
      .orderBy("createdAt", "desc")
      .get();
    const wTxns = wSnap.docs.map(d => {
      const data = d.data();
      return { id: d.id, type: "withdrawal", amount: data.amount, description: "Retiro - " + data.method, status: data.status, createdAt: data.createdAt };
    });

    let all = [...txns, ...wTxns].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (historyFilter !== "all") all = all.filter(t => t.type === historyFilter);

    if (all.length === 0) {
      listEl.innerHTML = '<div class="glass-card p-6 text-center text-sm text-muted">No hay movimientos</div>';
      return;
    }

    const statusIcons = {
      pending: '⏳',
      approved: '✅',
      rejected: '❌',
    };

    listEl.innerHTML = all.map(t => `
      <div class="txn-item glass-card">
        <div class="txn-icon ${t.type}">
          ${t.type === 'earning'
            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="17" y1="7" x2="7" y2="17"/><polyline points="17 17 7 17 7 7"/></svg>'}
        </div>
        <div class="txn-info flex-1">
          <p class="text-sm font-medium truncate">${t.description}</p>
          <p class="text-xs text-muted">${new Date(t.createdAt).toLocaleDateString()} ${t.status ? statusIcons[t.status] : ''}</p>
        </div>
        <span class="txn-amount ${t.type === 'earning' ? 'text-primary' : 'text-accent'}">
          ${t.type === 'earning' ? '+' : '-'}$${t.amount.toFixed(2)}
        </span>
      </div>
    `).join('');
  } catch (err) {
    listEl.innerHTML = '<div class="glass-card p-6 text-center text-sm text-muted">Error al cargar</div>';
    console.error(err);
  }
}

function setHistoryFilter(f) {
  historyFilter = f;
  renderHistory();
}

// ===========================
// ADMIN PAGE
// ===========================
let adminTab = "withdrawals";

async function renderAdmin() {
  if (!currentProfile || !currentProfile.isAdmin) {
    navigate("dashboard");
    return;
  }

  const tabsEl = document.getElementById("admin-tabs");
  tabsEl.innerHTML = [
    { key: "withdrawals", label: "💰 Retiros" },
    { key: "users", label: "👥 Usuarios" },
  ].map(t => `
    <button class="tab-btn ${adminTab === t.key ? 'active' : ''}" onclick="setAdminTab('${t.key}')">${t.label}</button>
  `).join('');

  const contentEl = document.getElementById("admin-content");
  contentEl.innerHTML = '<div class="text-center py-10 text-sm text-muted">Cargando...</div>';

  try {
    if (adminTab === "withdrawals") {
      const snap = await db.collection("withdrawals").orderBy("createdAt", "desc").get();
      if (snap.empty) {
        contentEl.innerHTML = '<div class="glass-card p-6 text-center text-sm text-muted">No hay retiros</div>';
        return;
      }
      const methodLabels = { tigo: "Tigo Money", bank: "Banco", qr: "QR/Billetera" };
      contentEl.innerHTML = snap.docs.map(d => {
        const w = { id: d.id, ...d.data() };
        const statusLabels = { pending: "Pendiente", approved: "Aprobado", rejected: "Rechazado" };
        const statusColors = { pending: "text-warning", approved: "text-primary", rejected: "text-destructive" };
        return `
          <div class="glass-card p-4 space-y-sm">
            <div class="flex items-center justify-between">
              <div>
                <p class="font-medium text-sm">${w.userName || ''}</p>
                <p class="text-xs text-muted">${w.userEmail || ''}</p>
              </div>
              <span class="text-primary font-bold">$${(w.amount || 0).toFixed(2)}</span>
            </div>
            <p class="text-xs text-muted">${methodLabels[w.method] || w.method} • ${w.details || ''}</p>
            <div class="flex items-center gap-2 text-xs">
              <span>${new Date(w.createdAt).toLocaleString()}</span>
              <span>•</span>
              <span class="${statusColors[w.status]}">${statusLabels[w.status]}</span>
            </div>
            ${w.status === "pending" ? `
              <div class="flex gap-2">
                <button class="btn btn-primary btn-sm btn-half" onclick="handleAdminWithdrawal('${w.id}','${w.userId}',${w.amount},'approved')">✅ Aprobar</button>
                <button class="btn btn-destructive-outline btn-sm btn-half" onclick="handleAdminWithdrawal('${w.id}','${w.userId}',${w.amount},'rejected')">❌ Rechazar</button>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    } else {
      const snap = await db.collection("users").get();
      contentEl.innerHTML = snap.docs.map(d => {
        const u = d.data();
        return `
          <div class="user-card glass-card">
            <div class="user-avatar gradient-primary" style="color:var(--primary-fg);">${(u.displayName || '?').charAt(0).toUpperCase()}</div>
            <div class="flex-1" style="min-width:0;">
              <p class="font-medium text-sm truncate">${u.displayName || ''}</p>
              <p class="text-xs text-muted truncate">${u.email || ''}</p>
            </div>
            <span class="text-primary font-bold text-sm">$${(u.balance || 0).toFixed(2)}</span>
          </div>
        `;
      }).join('');
    }
  } catch (err) {
    contentEl.innerHTML = '<div class="glass-card p-6 text-center text-sm text-muted">Error al cargar</div>';
    console.error(err);
  }
}

function setAdminTab(tab) {
  adminTab = tab;
  renderAdmin();
}

async function handleAdminWithdrawal(wId, userId, amount, action) {
  try {
    await db.collection("withdrawals").doc(wId).update({ status: action });
    if (action === "approved") {
      await db.collection("users").doc(userId).update({
        balance: firebase.firestore.FieldValue.increment(-amount),
      });
    }
    showToast(action === "approved" ? "Aprobado ✅" : "Rechazado ❌");
    renderAdmin();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// ===========================
// INIT
// ===========================
setupAuth();
setupWithdrawalForm();
