// Academic Deadline Reminder App
class AcademicReminder {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('academicTasks')) || [];
        this.currentFilter = 'all';
        this.currentPriorityFilter = '';
        this.searchTerm = '';
        
        this.initializeApp();
        this.loadTasks();
        this.setupEventListeners();
        this.checkUpcomingDeadlines();
    }

    initializeApp() {
        // Set minimum datetime for deadline input to current time
        const now = new Date();
        const localDateTime = now.toISOString().slice(0, 16);
        document.getElementById('deadline').min = localDateTime;
        
        // Initialize theme
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        this.updateThemeToggle(savedTheme);
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });

        // Clear form
        document.getElementById('clearForm').addEventListener('click', () => {
            document.getElementById('taskForm').reset();
        });

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchTerm = e.target.value.toLowerCase();
            this.loadTasks();
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.loadTasks();
            });
        });

        // Priority filter
        document.getElementById('priorityFilter').addEventListener('change', (e) => {
            this.currentPriorityFilter = e.target.value;
            this.loadTasks();
        });

        // Modal close
        document.querySelector('.close').addEventListener('click', () => {
            this.closeModal();
        });

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('editModal');
            if (e.target === modal) {
                this.closeModal();
            }
        });

        // Check deadlines every minute
        setInterval(() => this.checkUpcomingDeadlines(), 60000);
    }

    addTask() {
        const formData = new FormData(document.getElementById('taskForm'));
        
        const task = {
            id: Date.now().toString(),
            name: formData.get('taskName') || document.getElementById('taskName').value,
            course: formData.get('courseName') || document.getElementById('courseName').value,
            category: document.getElementById('taskCategory').value,
            deadline: document.getElementById('deadline').value,
            priority: document.getElementById('priority').value,
            status: document.getElementById('status').value,
            description: document.getElementById('description').value,
            createdAt: new Date().toISOString()
        };

        // Validate required fields
        if (!task.name || !task.course || !task.deadline) {
            this.showNotification('Harap isi semua field yang wajib!', 'error');
            return;
        }

        this.tasks.unshift(task);
        this.saveTasks();
        this.loadTasks();
        document.getElementById('taskForm').reset();
        this.showNotification('Tugas berhasil ditambahkan!', 'success');
    }

    editTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;

        const modal = document.getElementById('editModal');
        const form = document.getElementById('editForm');

        form.innerHTML = `
            <div class="form-grid">
                <div class="form-group">
                    <label for="editTaskName">Nama Tugas *</label>
                    <input type="text" id="editTaskName" value="${task.name}" required>
                </div>
                
                <div class="form-group">
                    <label for="editCourseName">Mata Kuliah *</label>
                    <input type="text" id="editCourseName" value="${task.course}" required>
                </div>
                
                <div class="form-group">
                    <label for="editTaskCategory">Kategori</label>
                    <select id="editTaskCategory">
                        <option value="tugas" ${task.category === 'tugas' ? 'selected' : ''}>Tugas</option>
                        <option value="quiz" ${task.category === 'quiz' ? 'selected' : ''}>Quiz</option>
                        <option value="uts" ${task.category === 'uts' ? 'selected' : ''}>UTS</option>
                        <option value="uas" ${task.category === 'uas' ? 'selected' : ''}>UAS</option>
                        <option value="proyek" ${task.category === 'proyek' ? 'selected' : ''}>Proyek</option>
                        <option value="lainnya" ${task.category === 'lainnya' ? 'selected' : ''}>Lainnya</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="editDeadline">Deadline *</label>
                    <input type="datetime-local" id="editDeadline" value="${task.deadline}" required>
                </div>
                
                <div class="form-group">
                    <label for="editPriority">Prioritas</label>
                    <select id="editPriority">
                        <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Rendah</option>
                        <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Sedang</option>
                        <option value="high" ${task.priority === 'high' ? 'selected' : ''}>Tinggi</option>
                        <option value="urgent" ${task.priority === 'urgent' ? 'selected' : ''}>Sangat Mendesak</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="editStatus">Status</label>
                    <select id="editStatus">
                        <option value="pending" ${task.status === 'pending' ? 'selected' : ''}>Belum Dikerjakan</option>
                        <option value="progress" ${task.status === 'progress' ? 'selected' : ''}>Sedang Dikerjakan</option>
                        <option value="completed" ${task.status === 'completed' ? 'selected' : ''}>Selesai</option>
                    </select>
                </div>
            </div>
            
            <div class="form-group full-width">
                <label for="editDescription">Deskripsi</label>
                <textarea id="editDescription">${task.description || ''}</textarea>
            </div>
            
            <div class="form-actions">
                <button type="submit" class="btn-primary">Update Tugas</button>
                <button type="button" id="cancelEdit" class="btn-secondary">Batal</button>
            </div>
        `;

        form.onsubmit = (e) => {
            e.preventDefault();
            this.updateTask(id);
        };

        document.getElementById('cancelEdit').onclick = () => {
            this.closeModal();
        };

        modal.style.display = 'block';
    }

    updateTask(id) {
        const taskIndex = this.tasks.findIndex(t => t.id === id);
        if (taskIndex === -1) return;

        this.tasks[taskIndex] = {
            ...this.tasks[taskIndex],
            name: document.getElementById('editTaskName').value,
            course: document.getElementById('editCourseName').value,
            category: document.getElementById('editTaskCategory').value,
            deadline: document.getElementById('editDeadline').value,
            priority: document.getElementById('editPriority').value,
            status: document.getElementById('editStatus').value,
            description: document.getElementById('editDescription').value
        };

        this.saveTasks();
        this.loadTasks();
        this.closeModal();
        this.showNotification('Tugas berhasil diupdate!', 'success');
    }

    deleteTask(id) {
        if (confirm('Apakah Anda yakin ingin menghapus tugas ini?')) {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveTasks();
            this.loadTasks();
            this.showNotification('Tugas berhasil dihapus!', 'success');
        }
    }

    updateTaskStatus(id, status) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.status = status;
            this.saveTasks();
            this.loadTasks();
            this.showNotification(`Status tugas diubah menjadi ${this.getStatusText(status)}`, 'success');
        }
    }

    loadTasks() {
        let filteredTasks = this.tasks;

        // Apply status filter
        if (this.currentFilter !== 'all') {
            filteredTasks = filteredTasks.filter(task => task.status === this.currentFilter);
        }

        // Apply priority filter
        if (this.currentPriorityFilter) {
            filteredTasks = filteredTasks.filter(task => task.priority === this.currentPriorityFilter);
        }

        // Apply search
        if (this.searchTerm) {
            filteredTasks = filteredTasks.filter(task => 
                task.name.toLowerCase().includes(this.searchTerm) ||
                task.course.toLowerCase().includes(this.searchTerm) ||
                task.description.toLowerCase().includes(this.searchTerm)
            );
        }

        this.renderTasks(filteredTasks);
        this.updateStats();
        this.renderUpcomingDeadlines();
    }

    renderTasks(tasks) {
        const tasksList = document.getElementById('tasksList');
        const emptyState = document.getElementById('emptyState');

        if (tasks.length === 0) {
            tasksList.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        tasksList.style.display = 'grid';
        emptyState.style.display = 'none';

        tasksList.innerHTML = tasks.map(task => `
            <div class="task-card priority-${task.priority}">
                <div class="status-badge status-${task.status}">
                    ${this.getStatusText(task.status)}
                </div>
                
                <div class="task-header">
                    <div>
                        <h3 class="task-title">${this.escapeHtml(task.name)}</h3>
                        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.5rem;">
                            <span class="task-course">${this.escapeHtml(task.course)}</span>
                            <span class="task-category">${this.getCategoryText(task.category)}</span>
                        </div>
                    </div>
                </div>

                <div class="task-deadline ${this.isDeadlineUrgent(task.deadline) ? 'urgent' : ''}">
                    ⏰ ${this.formatDateTime(task.deadline)}
                    ${this.isDeadlineUrgent(task.deadline) ? ' - MENDESAK!' : ''}
                </div>

                ${task.description ? `
                    <div class="task-description">
                        ${this.escapeHtml(task.description)}
                    </div>
                ` : ''}

                <div class="task-actions">
                    <button class="btn-small btn-edit" onclick="app.editTask('${task.id}')">
                        Edit
                    </button>
                    <button class="btn-small btn-delete" onclick="app.deleteTask('${task.id}')">
                        Hapus
                    </button>
                    ${task.status !== 'completed' ? `
                        <button class="btn-small btn-complete" onclick="app.updateTaskStatus('${task.id}', 'completed')">
                            Selesai
                        </button>
                    ` : ''}
                </div>
            </div>
        `).join('');
    }

    renderUpcomingDeadlines() {
        const upcomingList = document.getElementById('upcomingList');
        const threeDaysFromNow = new Date();
        threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

        const upcomingTasks = this.tasks
            .filter(task => {
                if (task.status === 'completed') return false;
                const deadline = new Date(task.deadline);
                return deadline <= threeDaysFromNow && deadline >= new Date();
            })
            .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
            .slice(0, 5);

        if (upcomingTasks.length === 0) {
            upcomingList.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">Tidak ada deadline mendatang dalam 3 hari.</p>';
            return;
        }

        upcomingList.innerHTML = upcomingTasks.map(task => `
            <div class="upcoming-item ${this.isDeadlineUrgent(task.deadline) ? 'urgent' : ''}">
                <div>
                    <strong>${this.escapeHtml(task.name)}</strong>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">
                        ${this.escapeHtml(task.course)} • ${this.getCategoryText(task.category)}
                    </div>
                </div>
                <div style="text-align: right;">
                    <div style="font-weight: 600; ${this.isDeadlineUrgent(task.deadline) ? 'color: var(--error);' : ''}">
                        ${this.formatDateTime(task.deadline)}
                    </div>
                    <div style="font-size: 0.8rem; color: var(--text-secondary);">
                        ${this.getTimeRemaining(task.deadline)}
                    </div>
                </div>
            </div>
        `).join('');
    }

    updateStats() {
        const now = new Date();
        const weekFromNow = new Date(now);
        weekFromNow.setDate(weekFromNow.getDate() + 7);

        const totalTasks = this.tasks.length;
        const weekDeadlines = this.tasks.filter(task => {
            const deadline = new Date(task.deadline);
            return deadline <= weekFromNow && deadline >= now && task.status !== 'completed';
        }).length;
        const inProgress = this.tasks.filter(task => task.status === 'progress').length;
        const completedTasks = this.tasks.filter(task => task.status === 'completed').length;

        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('weekDeadlines').textContent = weekDeadlines;
        document.getElementById('inProgress').textContent = inProgress;
        document.getElementById('completedTasks').textContent = completedTasks;
    }

    checkUpcomingDeadlines() {
        const now = new Date();
        const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

        const urgentTasks = this.tasks.filter(task => {
            if (task.status === 'completed') return false;
            const deadline = new Date(task.deadline);
            return deadline <= oneHourFromNow && deadline >= now;
        });

        urgentTasks.forEach(task => {
            if (!localStorage.getItem(`notified_${task.id}`)) {
                this.showNotification(
                    `⏰ Deadline mendekati: ${task.name} (${this.getTimeRemaining(task.deadline)})`,
                    'warning'
                );
                localStorage.setItem(`notified_${task.id}`, 'true');
            }
        });
    }

    // Helper methods
    saveTasks() {
        localStorage.setItem('academicTasks', JSON.stringify(this.tasks));
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        this.updateThemeToggle(newTheme);
    }

    updateThemeToggle(theme) {
        const toggle = document.getElementById('themeToggle');
        toggle.textContent = theme === 'light' ? '🌙' : '☀️';
    }

    closeModal() {
        document.getElementById('editModal').style.display = 'none';
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification ${type} show`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 5000);
    }

    isDeadlineUrgent(deadline) {
        const deadlineDate = new Date(deadline);
        const now = new Date();
        const timeDiff = deadlineDate.getTime() - now.getTime();
        const hoursDiff = timeDiff / (1000 * 60 * 60);
        return hoursDiff <= 24; // Urgent if within 24 hours
    }

    getTimeRemaining(deadline) {
        const now = new Date();
        const deadlineDate = new Date(deadline);
        const timeDiff = deadlineDate.getTime() - now.getTime();
        
        if (timeDiff <= 0) return 'Telah lewat deadline!';
        
        const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        
        if (days > 0) return `${days} hari ${hours} jam lagi`;
        if (hours > 0) return `${hours} jam lagi`;
        return 'Kurang dari 1 jam lagi!';
    }

    formatDateTime(dateTimeString) {
        const date = new Date(dateTimeString);
        return date.toLocaleDateString('id-ID', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    getStatusText(status) {
        const statusMap = {
            'pending': 'Belum Dikerjakan',
            'progress': 'Sedang Dikerjakan',
            'completed': 'Selesai'
        };
        return statusMap[status] || status;
    }

    getCategoryText(category) {
        const categoryMap = {
            'tugas': 'Tugas',
            'quiz': 'Quiz',
            'uts': 'UTS',
            'uas': 'UAS',
            'proyek': 'Proyek',
            'lainnya': 'Lainnya'
        };
        return categoryMap[category] || category;
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
}

// Initialize the app
const app = new AcademicReminder();

// Service Worker for PWA (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}