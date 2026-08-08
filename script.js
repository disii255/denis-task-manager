let tasks = JSON.parse(localStorage.getItem("kuTasks") || "[]");
let currentTheme = localStorage.getItem("kuTheme") || "light";

function saveTasks() {
    localStorage.setItem("kuTasks", JSON.stringify(tasks));
}

function generateTaskId() {
    return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function applyTheme() {
    document.body.classList.toggle("dark-mode", currentTheme === "dark");
    const button = document.getElementById("themeToggle");
    if (button) {
        button.textContent = currentTheme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
    }
}

function loadProfilePicture() {
    const savedImage = localStorage.getItem("denisProfilePic");
    const preview = document.getElementById("profilePreview");
    const hint = document.getElementById("profileHint");
    if (preview && savedImage) {
        preview.src = savedImage;
        if (hint) hint.textContent = "Click to change";
    } else if (hint) {
        hint.textContent = "Upload photo";
    }
}

function savePhoneNumber() {
    const phoneInput = document.getElementById("phoneInput");
    const savedPhoneText = document.getElementById("savedPhoneText");
    const phone = phoneInput.value.trim();

    if (!phone) {
        alert("Please enter a phone number.");
        return;
    }

    localStorage.setItem("denisPhoneNumber", phone);
    if (savedPhoneText) {
        savedPhoneText.textContent = `Saved phone number: ${phone}`;
    }
    phoneInput.value = "";
}

function loadPhoneNumber() {
    const savedPhone = localStorage.getItem("denisPhoneNumber");
    const savedPhoneText = document.getElementById("savedPhoneText");
    if (savedPhoneText) {
        savedPhoneText.textContent = savedPhone
            ? `Saved phone number: ${savedPhone}`
            : "No phone number saved yet.";
    }
}

function handleProfilePictureUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        const imageData = e.target.result;
        localStorage.setItem("denisProfilePic", imageData);
        const preview = document.getElementById("profilePreview");
        const hint = document.getElementById("profileHint");
        if (preview) {
            preview.src = imageData;
        }
        if (hint) {
            hint.textContent = "Click to change";
        }
    };
    reader.readAsDataURL(file);
}

function clearProfilePicture() {
    localStorage.removeItem("denisProfilePic");
    const preview = document.getElementById("profilePreview");
    const hint = document.getElementById("profileHint");
    if (preview) {
        preview.src = "https://via.placeholder.com/90?text=Profile";
    }
    if (hint) {
        hint.textContent = "Upload photo";
    }
}

function toggleTheme() {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    localStorage.setItem("kuTheme", currentTheme);
    applyTheme();
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Unable to read file"));
        reader.readAsDataURL(file);
    });
}

async function addTask() {
    const taskText = document.getElementById("taskInput").value.trim();
    const taskDate = document.getElementById("dateInput").value;
    const taskType = document.getElementById("typeInput").value;
    const priority = document.getElementById("priorityInput").value;
    const reminder = document.getElementById("reminderInput").value;
    const notes = document.getElementById("notesInput").value.trim();
    const fileInput = document.getElementById("fileInput");
    const selectedFile = fileInput.files[0];

    if (!taskText || !taskDate) {
        alert("Please enter task and date!");
        return;
    }

    let attachment = null;

    if (selectedFile) {
        try {
            const dataUrl = await fileToBase64(selectedFile);
            attachment = { name: selectedFile.name, data: dataUrl };
        } catch (error) {
            alert("Could not upload the selected file.");
            return;
        }
    }

    tasks.push({
        id: generateTaskId(),
        text: taskText,
        date: taskDate,
        type: taskType,
        priority,
        reminder,
        notes,
        done: false,
        attachment
    });

    saveTasks();
    showTasks();

    document.getElementById("taskInput").value = "";
    document.getElementById("dateInput").value = "";
    document.getElementById("priorityInput").value = "Medium";
    document.getElementById("reminderInput").value = "";
    document.getElementById("notesInput").value = "";
    fileInput.value = "";
}

function getCountdownLabel(task) {
    if (!task.date) return "";
    if (task.done) return '<span class="countdown-badge countdown-done">Completed</span>';

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(task.date);
    dueDate.setHours(0, 0, 0, 0);
    const diffDays = Math.round((dueDate - today) / 86400000);

    if (diffDays < 0) {
        return `<span class="countdown-badge countdown-overdue">Overdue by ${Math.abs(diffDays)} day(s)</span>`;
    }

    if (diffDays === 0) {
        return '<span class="countdown-badge countdown-upcoming">Due today</span>';
    }

    return `<span class="countdown-badge countdown-upcoming">${diffDays} day(s) left</span>`;
}

function updateStats() {
    const completed = tasks.filter((task) => task.done).length;
    const pending = tasks.filter((task) => !task.done).length;
    const overdue = tasks.filter((task) => !task.done && task.date && new Date(task.date) < new Date(new Date().setHours(0, 0, 0, 0))).length;
    const total = completed + pending;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

    document.getElementById("completedCount").textContent = completed;
    document.getElementById("pendingCount").textContent = pending;
    document.getElementById("overdueCount").textContent = overdue;
    document.getElementById("progressText").textContent = `${progress}%`;
    document.getElementById("progressFill").style.width = `${progress}%`;
}

function showTasks() {
    const list = document.getElementById("taskList");
    const searchTerm = document.getElementById("searchInput").value.trim().toLowerCase();
    const selectedFilter = document.getElementById("filterSelect")?.value || "All";
    list.innerHTML = "";

    const filteredTasks = tasks.filter((task) => {
        const matchesCategory = selectedFilter === "All" || task.type === selectedFilter;
        const taskText = `${task.text} ${task.type} ${task.priority}`.toLowerCase();
        return matchesCategory && taskText.includes(searchTerm);
    });

    filteredTasks.slice()
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .forEach((task) => {
            const safeText = escapeHtml(task.text);
            const safeType = escapeHtml(task.type);
            const safeDate = escapeHtml(task.date || "No date");
            const priorityClass = `priority-${(task.priority || "Medium").toLowerCase()}`;
            const reminderInfo = task.reminder
                ? `<p class="reminder-info">Reminder: ${escapeHtml(task.reminder)}</p>`
                : "";
            const attachmentHtml = task.attachment
                ? `<a class="attachment-link" href="${task.attachment.data}" download="${escapeHtml(task.attachment.name)}">📎 ${escapeHtml(task.attachment.name)}</a>`
                : "";
            const notesHtml = task.notes
                ? `<p class="reminder-info">Notes: ${escapeHtml(task.notes)}</p>`
                : "";

            list.innerHTML += `
                <div class="task-item ${task.done ? "done" : ""}" draggable="true" data-task-id="${task.id}" ondragstart="dragStart('${task.id}')" ondragover="dragOver(event, '${task.id}')" ondrop="dropTask(event, '${task.id}')" ondragend="dragEnd()">
                    <div class="task-info" onclick="toggleDone('${task.id}')" style="cursor:pointer;">
                        <h3>[${safeType}] ${safeText}</h3>
                        <p>Due: ${safeDate}</p>
                        <span class="priority-badge ${priorityClass}">${escapeHtml(task.priority || "Medium")}</span>
                        ${getCountdownLabel(task)}
                        ${reminderInfo}
                        ${notesHtml}
                        ${attachmentHtml}
                    </div>
                    <div class="task-actions">
                        <button class="edit-btn" onclick="startEdit('${task.id}')">Edit</button>
                        <button class="delete-btn" onclick="deleteTask('${task.id}')">Delete</button>
                    </div>
                </div>
            `;
        });

    updateStats();
}

function toggleDone(taskId) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    task.done = !task.done;
    saveTasks();
    showTasks();
}

function deleteTask(taskId) {
    tasks = tasks.filter((task) => task.id !== taskId);
    saveTasks();
    showTasks();
}

function clearCompletedTasks() {
    const hasCompleted = tasks.some((task) => task.done);
    if (!hasCompleted) return;

    const confirmClear = confirm("Remove all completed tasks?");
    if (!confirmClear) return;

    tasks = tasks.filter((task) => !task.done);
    saveTasks();
    showTasks();
}

let draggedTaskId = null;

function dragStart(taskId) {
    draggedTaskId = taskId;
    document.querySelectorAll('.task-item').forEach((item) => item.classList.remove('dragging'));
    const current = document.querySelector(`[data-task-id="${taskId}"]`);
    if (current) current.classList.add('dragging');
}

function dragOver(event, taskId) {
    event.preventDefault();
    document.querySelectorAll('.task-item').forEach((item) => item.classList.remove('drop-target'));
    const current = document.querySelector(`[data-task-id="${taskId}"]`);
    if (current) current.classList.add('drop-target');
}

function dropTask(event, targetTaskId) {
    event.preventDefault();
    if (!draggedTaskId || draggedTaskId === targetTaskId) return;

    const fromIndex = tasks.findIndex((task) => task.id === draggedTaskId);
    const toIndex = tasks.findIndex((task) => task.id === targetTaskId);

    if (fromIndex < 0 || toIndex < 0) return;

    const [movedTask] = tasks.splice(fromIndex, 1);
    tasks.splice(toIndex, 0, movedTask);
    saveTasks();
    showTasks();
}

function dragEnd() {
    document.querySelectorAll('.task-item').forEach((item) => item.classList.remove('dragging', 'drop-target'));
    draggedTaskId = null;
}

function startEdit(taskId) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    document.getElementById("editTaskSection").hidden = false;
    document.getElementById("editTaskId").value = task.id;
    document.getElementById("editTaskInput").value = task.text;
    document.getElementById("editDateInput").value = task.date;
    document.getElementById("editTypeInput").value = task.type;
    document.getElementById("editPriorityInput").value = task.priority || "Medium";
    document.getElementById("editReminderInput").value = task.reminder || "";
    document.getElementById("editNotesInput").value = task.notes || "";
    document.getElementById("editAttachmentHint").textContent = task.attachment
        ? `Current attachment: ${task.attachment.name}`
        : "No attachment yet";
    document.getElementById("editFileInput").value = "";
}

async function saveEditedTask() {
    const taskId = document.getElementById("editTaskId").value;
    const task = tasks.find((item) => item.id === taskId);
    const editedText = document.getElementById("editTaskInput").value.trim();
    const editedDate = document.getElementById("editDateInput").value;
    const editedType = document.getElementById("editTypeInput").value;
    const editedPriority = document.getElementById("editPriorityInput").value;
    const editedReminder = document.getElementById("editReminderInput").value;
    const editedNotes = document.getElementById("editNotesInput").value.trim();
    const selectedFile = document.getElementById("editFileInput").files[0];

    if (!task) return;
    if (!editedText || !editedDate) {
        alert("Please enter task and date!");
        return;
    }

    task.text = editedText;
    task.date = editedDate;
    task.type = editedType;
    task.priority = editedPriority;
    task.reminder = editedReminder;
    task.notes = editedNotes;

    if (selectedFile) {
        try {
            const dataUrl = await fileToBase64(selectedFile);
            task.attachment = { name: selectedFile.name, data: dataUrl };
        } catch (error) {
            alert("Could not upload the selected file.");
            return;
        }
    }

    saveTasks();
    showTasks();
    cancelEdit();
}

function cancelEdit() {
    document.getElementById("editTaskSection").hidden = true;
    document.getElementById("editTaskInput").value = "";
    document.getElementById("editDateInput").value = "";
    document.getElementById("editTypeInput").value = "Assignment";
    document.getElementById("editPriorityInput").value = "Medium";
    document.getElementById("editReminderInput").value = "";
    document.getElementById("editNotesInput").value = "";
    document.getElementById("editAttachmentHint").textContent = "No attachment yet";
    document.getElementById("editTaskId").value = "";
    document.getElementById("editFileInput").value = "";
}

function initializeTasks() {
    tasks = tasks.map((task) => ({
        ...task,
        id: task.id || generateTaskId(),
        priority: task.priority || "Medium",
        reminder: task.reminder || "",
        notes: task.notes || ""
    }));
    saveTasks();
    applyTheme();
    loadProfilePicture();
    loadPhoneNumber();
    showTasks();
}

window.onload = initializeTasks;
document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("searchInput")?.addEventListener("input", showTasks);
    document.getElementById("filterSelect")?.addEventListener("change", showTasks);
    document.getElementById("profilePicInput")?.addEventListener("change", handleProfilePictureUpload);
    document.getElementById("profilePhotoLabel")?.addEventListener("click", (event) => {
        const preview = document.getElementById("profilePreview");
        const hasImage = preview && preview.src && !preview.src.includes("via.placeholder.com");
        if (hasImage) {
            const confirmRemove = confirm("Remove current profile photo?");
            if (confirmRemove) {
                clearProfilePicture();
            }
        }
    });
    requestNotificationPermission();
});

function requestNotificationPermission() {
    if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
    }
}

function showReminderNotification(task) {
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Task reminder", { body: task.text });
    } else {
        alert(`Reminder: ${task.text}`);
    }
}

function scheduleReminder(task) {
    if (!task.reminder || task.done) return;

    const [hours, minutes] = task.reminder.split(":").map(Number);
    const reminderTime = new Date(task.date ? `${task.date}T00:00:00` : new Date());
    reminderTime.setHours(hours, minutes, 0, 0);

    const now = new Date();
    if (reminderTime > now) {
        const delay = reminderTime - now;
        setTimeout(() => {
            showReminderNotification(task);
        }, delay);
    }
}

function checkReminders() {
    tasks.forEach((task) => scheduleReminder(task));
}

setInterval(checkReminders, 60000);
window.addEventListener("load", checkReminders);