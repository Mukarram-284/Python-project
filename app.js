const listEl = document.getElementById("todo-list");
const emptyEl = document.getElementById("empty-state");
const statsEl = document.getElementById("stats");
const formEl = document.getElementById("add-form");
const inputEl = document.getElementById("todo-input");
const clearBtn = document.getElementById("clear-completed");

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

function renderItem(todo) {
  const li = document.createElement("li");
  li.className = `todo-item${todo.done ? " done" : ""}`;
  li.dataset.id = todo.id;

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "todo-check";
  check.checked = !!todo.done;
  check.setAttribute("aria-label", `Mark "${todo.text}" as ${todo.done ? "incomplete" : "complete"}`);

  const span = document.createElement("span");
  span.className = "todo-text";
  span.textContent = todo.text;

  const del = document.createElement("button");
  del.type = "button";
  del.className = "todo-delete";
  del.textContent = "×";
  del.setAttribute("aria-label", `Delete "${todo.text}"`);

  check.addEventListener("change", () => toggleTodo(todo.id, check.checked, li));
  del.addEventListener("click", () => deleteTodo(todo.id, li));

  li.append(check, span, del);
  return li;
}

function updateStats(todos) {
  const active = todos.filter((t) => !t.done).length;
  const completed = todos.length - active;

  if (todos.length === 0) {
    statsEl.textContent = "";
  } else if (completed === 0) {
    statsEl.textContent = `${active} item${active === 1 ? "" : "s"} left`;
  } else {
    statsEl.textContent = `${active} left · ${completed} done`;
  }

  clearBtn.hidden = completed === 0;
}

async function loadTodos() {
  const todos = await api("/api/todos");
  listEl.replaceChildren(...todos.map(renderItem));
  emptyEl.hidden = todos.length > 0;
  updateStats(todos);
}

async function toggleTodo(id, done, li) {
  try {
    const updated = await api(`/api/todos/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ done }),
    });
    li.classList.toggle("done", updated.done);
    await loadTodos();
  } catch (err) {
    alert(err.message);
    await loadTodos();
  }
}

async function deleteTodo(id, li) {
  li.style.opacity = "0.5";
  try {
    await api(`/api/todos/${id}`, { method: "DELETE" });
    await loadTodos();
  } catch (err) {
    li.style.opacity = "";
    alert(err.message);
  }
}

formEl.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = inputEl.value.trim();
  if (!text) return;

  const btn = formEl.querySelector("button[type=submit]");
  btn.disabled = true;

  try {
    await api("/api/todos", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
    inputEl.value = "";
    await loadTodos();
    inputEl.focus();
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
  }
});

clearBtn.addEventListener("click", async () => {
  try {
    await api("/api/todos/clear-completed", { method: "DELETE" });
    await loadTodos();
  } catch (err) {
    alert(err.message);
  }
});

loadTodos();
