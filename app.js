const STORAGE_KEY = "student-task-management";
const THEME_KEY = "student-task-theme";

const taskForm = document.querySelector("#taskForm");
const taskIdInput = document.querySelector("#taskId");
const taskNameInput = document.querySelector("#taskName");
const courseNameInput = document.querySelector("#courseName");
const deadlineInput = document.querySelector("#deadline");
const statusInput = document.querySelector("#status");
const notesInput = document.querySelector("#notes");
const courseFilter = document.querySelector("#courseFilter");
const searchInput = document.querySelector("#searchInput");
const sortSelect = document.querySelector("#sortSelect");
const taskList = document.querySelector("#taskList");
const emptyState = document.querySelector("#emptyState");
const taskTemplate = document.querySelector("#taskTemplate");
const formTitle = document.querySelector("#formTitle");
const submitBtn = document.querySelector("#submitBtn");
const cancelEditBtn = document.querySelector("#cancelEditBtn");
const themeToggle = document.querySelector("#themeToggle");
const themeLabel = document.querySelector("#themeLabel");
const completionRate = document.querySelector("#completionRate");
const completionBar = document.querySelector("#completionBar");
const deadlineAlert = document.querySelector("#deadlineAlert");
const deadlineAlertTitle = document.querySelector("#deadlineAlertTitle");
const deadlineAlertList = document.querySelector("#deadlineAlertList");

const statusLabel = {
  belum: "Belum dikerjakan",
  proses: "Proses",
  selesai: "Selesai",
};

let tasks = loadTasks();
let activeTheme = localStorage.getItem(THEME_KEY) || "light";

function loadTasks() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);

  if (savedTasks) {
    try {
      return JSON.parse(savedTasks);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  const today = new Date();
  const sampleDate = new Date(today);
  sampleDate.setDate(today.getDate() + 2);

  return [
    {
      id: crypto.randomUUID(),
      name: "Presentasi Sistem Informasi",
      course: "Analisis Sistem",
      deadline: sampleDate.toISOString().slice(0, 10),
      status: "proses",
      notes: "Siapkan slide, diagram proses, dan pembagian materi kelompok.",
    },
  ];
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function formatDate(value) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function getDaysLeft(value) {
  const today = new Date();
  const deadline = new Date(`${value}T00:00:00`);
  today.setHours(0, 0, 0, 0);
  return Math.ceil((deadline - today) / 86400000);
}

function getDeadlineText(value) {
  const daysLeft = getDaysLeft(value);

  if (daysLeft < 0) return `Terlambat ${Math.abs(daysLeft)} hari`;
  if (daysLeft === 0) return "Hari ini";
  if (daysLeft === 1) return "Besok";
  return `${formatDate(value)} - ${daysLeft} hari lagi`;
}

function updateDashboard() {
  const total = tasks.length;
  const todo = tasks.filter((task) => task.status === "belum").length;
  const progress = tasks.filter((task) => task.status === "proses").length;
  const done = tasks.filter((task) => task.status === "selesai").length;
  const urgent = tasks.filter((task) => {
    const daysLeft = getDaysLeft(task.deadline);
    return task.status !== "selesai" && daysLeft >= 0 && daysLeft <= 3;
  }).length;
  const completion = total === 0 ? 0 : Math.round((done / total) * 100);

  document.querySelector("#totalTasks").textContent = total;
  document.querySelector("#todoTasks").textContent = todo;
  document.querySelector("#progressTasks").textContent = progress;
  document.querySelector("#doneTasks").textContent = done;
  document.querySelector("#urgentTasks").textContent = urgent;
  document.querySelector("#railProgress").textContent = progress;
  document.querySelector("#railDone").textContent = done;
  completionRate.textContent = `${completion}%`;
  completionBar.style.width = `${completion}%`;
}

function updateDeadlineAlert() {
  const alertTasks = tasks
    .filter((task) => task.status !== "selesai" && getDaysLeft(task.deadline) <= 0)
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  deadlineAlert.classList.toggle("hidden", alertTasks.length === 0);
  deadlineAlertList.innerHTML = "";

  if (alertTasks.length === 0) return;

  const todayCount = alertTasks.filter((task) => getDaysLeft(task.deadline) === 0).length;
  const overdueCount = alertTasks.length - todayCount;

  if (todayCount > 0 && overdueCount > 0) {
    deadlineAlertTitle.textContent = `${todayCount} tugas hari ini, ${overdueCount} terlambat`;
  } else if (todayCount > 0) {
    deadlineAlertTitle.textContent = `${todayCount} tugas deadline hari ini`;
  } else {
    deadlineAlertTitle.textContent = `${overdueCount} tugas sudah melewati deadline`;
  }

  alertTasks.forEach((task) => {
    const daysLeft = getDaysLeft(task.deadline);
    const item = document.createElement("article");
    item.className = "deadline-alert-item";
    item.innerHTML = `
      <div>
        <strong></strong>
        <span></span>
      </div>
      <div class="deadline-alert-badge"></div>
    `;
    item.querySelector("strong").textContent = task.name;
    item.querySelector("span").textContent = task.course;
    item.querySelector(".deadline-alert-badge").textContent = daysLeft === 0
      ? "Hari ini"
      : `Terlambat ${Math.abs(daysLeft)} hari`;
    deadlineAlertList.append(item);
  });
}

function updateCourseFilter() {
  const selected = courseFilter.value;
  const courses = [...new Set(tasks.map((task) => task.course))].sort((a, b) => a.localeCompare(b));

  courseFilter.innerHTML = '<option value="all">Semua</option>';
  courses.forEach((course) => {
    const option = document.createElement("option");
    option.value = course;
    option.textContent = course;
    courseFilter.append(option);
  });

  courseFilter.value = courses.includes(selected) ? selected : "all";
}

function renderTasks() {
  const selectedCourse = courseFilter.value;
  const query = searchInput.value.trim().toLowerCase();
  const statusOrder = { belum: 1, proses: 2, selesai: 3 };
  const filteredTasks = tasks
    .filter((task) => selectedCourse === "all" || task.course === selectedCourse)
    .filter((task) => {
      const searchableText = `${task.name} ${task.course} ${task.notes}`.toLowerCase();
      return searchableText.includes(query);
    })
    .sort((a, b) => {
      if (sortSelect.value === "status") return statusOrder[a.status] - statusOrder[b.status];
      if (sortSelect.value === "course") return a.course.localeCompare(b.course);
      return new Date(a.deadline) - new Date(b.deadline);
    });

  taskList.innerHTML = "";
  emptyState.classList.toggle("hidden", filteredTasks.length > 0);

  filteredTasks.forEach((task) => {
    const card = taskTemplate.content.firstElementChild.cloneNode(true);
    const statusPill = card.querySelector(".status-pill");
    const deadlineChip = card.querySelector(".deadline-chip");

    card.querySelector("h3").textContent = task.name;
    card.querySelector(".course-line").textContent = task.course;
    card.querySelector(".note-line").textContent = task.notes || "Tanpa catatan tambahan.";
    statusPill.textContent = statusLabel[task.status];
    statusPill.classList.add(`status-${task.status}`);
    deadlineChip.textContent = getDeadlineText(task.deadline);
    deadlineChip.classList.toggle("overdue", getDaysLeft(task.deadline) < 0 && task.status !== "selesai");

    card.querySelector(".next-status").textContent = getNextStatusLabel(task.status);
    card.querySelector(".next-status").addEventListener("click", () => moveStatusForward(task.id));
    card.querySelector(".edit").addEventListener("click", () => startEdit(task.id));
    card.querySelector(".delete").addEventListener("click", () => deleteTask(task.id));
    taskList.append(card);
  });
}

function resetForm() {
  taskForm.reset();
  taskIdInput.value = "";
  formTitle.textContent = "Tambah Tugas";
  submitBtn.textContent = "Simpan Tugas";
  cancelEditBtn.classList.add("hidden");
}

function startEdit(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;

  taskIdInput.value = task.id;
  taskNameInput.value = task.name;
  courseNameInput.value = task.course;
  deadlineInput.value = task.deadline;
  statusInput.value = task.status;
  notesInput.value = task.notes;
  formTitle.textContent = "Edit Tugas";
  submitBtn.textContent = "Update Tugas";
  cancelEditBtn.classList.remove("hidden");
  taskNameInput.focus();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  updateView();
  if (taskIdInput.value === id) resetForm();
}

function getNextStatusLabel(status) {
  if (status === "belum") return "Mulai";
  if (status === "proses") return "Selesai";
  return "Ulang";
}

function moveStatusForward(id) {
  const nextStatus = {
    belum: "proses",
    proses: "selesai",
    selesai: "belum",
  };

  tasks = tasks.map((task) => (
    task.id === id ? { ...task, status: nextStatus[task.status] } : task
  ));
  saveTasks();
  updateView();
}

function applyTheme(theme) {
  activeTheme = theme;
  document.documentElement.dataset.theme = activeTheme;
  themeToggle.setAttribute("aria-pressed", String(activeTheme === "dark"));
  themeLabel.textContent = activeTheme === "dark" ? "Tema Terang" : "Tema Gelap";
  localStorage.setItem(THEME_KEY, activeTheme);
}

function updateView() {
  updateCourseFilter();
  updateDashboard();
  updateDeadlineAlert();
  renderTasks();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const taskData = {
    id: taskIdInput.value || crypto.randomUUID(),
    name: taskNameInput.value.trim(),
    course: courseNameInput.value.trim(),
    deadline: deadlineInput.value,
    status: statusInput.value,
    notes: notesInput.value.trim(),
  };

  if (taskIdInput.value) {
    tasks = tasks.map((task) => (task.id === taskData.id ? taskData : task));
  } else {
    tasks.push(taskData);
  }

  saveTasks();
  resetForm();
  updateView();
});

courseFilter.addEventListener("change", renderTasks);
searchInput.addEventListener("input", renderTasks);
sortSelect.addEventListener("change", renderTasks);
cancelEditBtn.addEventListener("click", resetForm);
themeToggle.addEventListener("click", () => {
  applyTheme(activeTheme === "dark" ? "light" : "dark");
});

applyTheme(activeTheme);
updateView();
