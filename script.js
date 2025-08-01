/*****************************
 * 1. INISIALISASI SUPABASE  *
 *****************************/
const supabaseUrl = 'https://dcgvktohuxgcpevjyfvg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRjZ3ZrdG9odXhnY3Bldmp5ZnZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQwNTE2NTAsImV4cCI6MjA2OTYyNzY1MH0.QFJ-3GGTQvGfmDTerdDMEuk1M0kVlXiPhGIYW5giL1k';
const supabase = supabase.createClient(supabaseUrl, supabaseKey);

/*****************************
 * 2. FUNGSI CRUD TASK       *
 *****************************/

// Fungsi simpan task (CREATE)
async function saveTask(task) {
  const { data, error } = await supabase
    .from('tasks')
    .insert([{
      name: task.name,
      subject: task.subject,
      due_date: task.dueDate,
      priority: task.priority,
      description: task.description,
      day: getDayOfWeek(task.dueDate),
      user_id: (await supabase.auth.getUser()).data.user?.id || null
    }])
    .select();

  if (error) {
    showAlert('Gagal menyimpan: ' + error.message, 'error');
    return null;
  }
  return data[0];
}

// Fungsi baca task (READ)
async function loadTasks(filterDay = 'all') {
  let query = supabase
    .from('tasks')
    .select('*')
    .order('due_date', { ascending: true });

  if (filterDay !== 'all') {
    query = query.eq('day', filterDay);
  }

  const { data, error } = await query;
  
  if (error) {
    showAlert('Gagal memuat tugas', 'error');
    return [];
  }
  return data;
}

// Fungsi update task (UPDATE)
async function updateTask(taskId, updates) {
  const { error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', taskId);

  if (error) showAlert('Gagal update: ' + error.message, 'error');
  return !error;
}

// Fungsi hapus task (DELETE)
async function deleteTask(taskId) {
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId);

  if (error) showAlert('Gagal menghapus: ' + error.message, 'error');
  return !error;
}

/*****************************
 * 3. AUTHENTIKASI           *
 *****************************/

// Cek status login saat load
async function checkAuth() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

// Fungsi login
async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (error) {
    showAlert(error.message, 'error');
    return null;
  }
  return data.user;
}

// Fungsi logout
async function logout() {
  await supabase.auth.signOut();
}

/*****************************
 * 4. EVENT HANDLERS         *
 *****************************/

// Form submit handler (modifikasi)
document.getElementById('taskForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const task = {
    name: document.getElementById('taskName').value,
    subject: document.getElementById('subject').value,
    dueDate: document.getElementById('dueDate').value,
    priority: document.getElementById('priority').value,
    description: document.getElementById('description').value
  };

  await saveTask(task);
  loadTasks();
  e.target.reset();
});

// Complete task handler (modifikasi)
document.querySelectorAll('.btn-complete').forEach(btn => {
  btn.addEventListener('click', async function() {
    await updateTask(this.dataset.id, { is_completed: true });
    loadTasks();
  });
});
    
    // Check if we're on the history page
    if (document.querySelector('.history-section')) {
        loadHistoryTasks();
        setupHistoryFilters();
    } else {
        // We're on the main page
        loadTasks();
        setupDayFilters();
        setupTaskForm();
    }
});

function initializeApp() {
    // Initialize local storage if not exists
    if (!localStorage.getItem('schoolTasks')) {
        localStorage.setItem('schoolTasks', JSON.stringify([]));
    }
}

function setupTaskForm() {
    const taskForm = document.getElementById('taskForm');
    
    taskForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Get form values
        const taskName = document.getElementById('taskName').value;
        const subject = document.getElementById('subject').value;
        const dueDate = document.getElementById('dueDate').value;
        const priority = document.getElementById('priority').value;
        const description = document.getElementById('description').value;
        
        // Create task object
        const task = {
            id: Date.now().toString(),
            name: taskName,
            subject: subject,
            dueDate: dueDate,
            priority: priority,
            description: description,
            completed: false,
            createdAt: new Date().toISOString(),
            day: getDayOfWeek(dueDate)
        };
        
        // Save task
        saveTask(task);
        
        // Reset form
        taskForm.reset();
        
        // Reload tasks
        loadTasks();
    });
}

function saveTask(task) {
    const tasks = JSON.parse(localStorage.getItem('schoolTasks'));
    tasks.push(task);
    localStorage.setItem('schoolTasks', JSON.stringify(tasks));
}

function loadTasks(filterDay = 'all') {
    const taskContainer = document.getElementById('taskContainer');
    taskContainer.innerHTML = '';
    
    const tasks = JSON.parse(localStorage.getItem('schoolTasks'));
    
    // Filter tasks by day if needed
    let filteredTasks = tasks;
    if (filterDay !== 'all') {
        filteredTasks = tasks.filter(task => task.day === filterDay);
    }
    
    // Sort tasks by due date (soonest first)
    filteredTasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    
    // Get today's date for overdue check
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (filteredTasks.length === 0) {
        taskContainer.innerHTML = '<p class="no-tasks">No tasks found. Add a new task to get started!</p>';
        return;
    }
    
    filteredTasks.forEach(task => {
        const dueDate = new Date(task.dueDate);
        const isOverdue = dueDate < today && !task.completed;
        
        const taskCard = document.createElement('div');
        taskCard.className = `task-card ${task.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}`;
        
        taskCard.innerHTML = `
            <div class="task-header">
                <h3 class="task-title">${task.name}</h3>
                <span class="task-priority priority-${task.priority.toLowerCase()}">${task.priority}</span>
            </div>
            <div class="task-meta">
                <span><i class="fas fa-book"></i> ${task.subject}</span>
                <span><i class="fas fa-calendar-day"></i> ${formatDate(task.dueDate)}</span>
                <span><i class="fas fa-clock"></i> ${task.day}</span>
            </div>
            ${task.description ? `<p class="task-description">${task.description}</p>` : ''}
            <div class="task-actions">
                <button class="task-btn btn-complete" data-id="${task.id}">
                    <i class="fas fa-check"></i> ${task.completed ? 'Completed' : 'Mark Complete'}
                </button>
                <button class="task-btn btn-edit" data-id="${task.id}">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="task-btn btn-delete" data-id="${task.id}">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        `;
        
        taskContainer.appendChild(taskCard);
    });
    
    // Add event listeners to buttons
    document.querySelectorAll('.btn-complete').forEach(btn => {
        btn.addEventListener('click', function() {
            toggleTaskComplete(this.dataset.id);
        });
    });
    
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', function() {
            editTask(this.dataset.id);
        });
    });
    
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function() {
            deleteTask(this.dataset.id);
        });
    });
}

function toggleTaskComplete(taskId) {
    const tasks = JSON.parse(localStorage.getItem('schoolTasks'));
    const taskIndex = tasks.findIndex(task => task.id === taskId);
    
    if (taskIndex !== -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        localStorage.setItem('schoolTasks', JSON.stringify(tasks));
        loadTasks();
    }
}

function editTask(taskId) {
    const tasks = JSON.parse(localStorage.getItem('schoolTasks'));
    const task = tasks.find(task => task.id === taskId);
    
    if (task) {
        // Fill the form with task data
        document.getElementById('taskName').value = task.name;
        document.getElementById('subject').value = task.subject;
        document.getElementById('dueDate').value = task.dueDate;
        document.getElementById('priority').value = task.priority;
        document.getElementById('description').value = task.description || '';
        
        // Remove the task from storage (will be re-added when form is submitted)
        const updatedTasks = tasks.filter(t => t.id !== taskId);
        localStorage.setItem('schoolTasks', JSON.stringify(updatedTasks));
        
        // Scroll to form
        document.querySelector('.task-form').scrollIntoView({ behavior: 'smooth' });
    }
}

function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        const tasks = JSON.parse(localStorage.getItem('schoolTasks'));
        const updatedTasks = tasks.filter(task => task.id !== taskId);
        localStorage.setItem('schoolTasks', JSON.stringify(updatedTasks));
        loadTasks();
    }
}

function setupDayFilters() {
    document.querySelectorAll('.day-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            // Remove active class from all buttons
            document.querySelectorAll('.day-btn').forEach(b => b.classList.remove('active'));
            
            // Add active class to clicked button
            this.classList.add('active');
            
            // Load tasks for selected day
            loadTasks(this.dataset.day);
        });
    });
}

function loadHistoryTasks() {
    const historyContainer = document.getElementById('historyContainer');
    historyContainer.innerHTML = '';
    
    const tasks = JSON.parse(localStorage.getItem('schoolTasks'));
    
    // Sort tasks by creation date (newest first)
    tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    if (tasks.length === 0) {
        historyContainer.innerHTML = '<p class="no-tasks">No task history found.</p>';
        return;
    }
    
    tasks.forEach(task => {
        const dueDate = new Date(task.dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        let status = 'pending';
        if (task.completed) {
            status = 'completed';
        } else if (dueDate < today) {
            status = 'overdue';
        }
        
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        
        historyItem.innerHTML = `
            <div class="history-info">
                <h3 class="history-title">${task.name}</h3>
                <div class="history-meta">
                    <span><i class="fas fa-book"></i> ${task.subject}</span>
                    <span><i class="fas fa-calendar-day"></i> ${formatDate(task.dueDate)}</span>
                    <span><i class="fas fa-clock"></i> ${task.day}</span>
                    <span class="history-status status-${status}">${status}</span>
                </div>
            </div>
            <div class="history-actions">
                <button class="task-btn btn-delete" data-id="${task.id}">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        `;
        
        historyContainer.appendChild(historyItem);
    });
    
    // Add event listeners to delete buttons
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function() {
            deleteTask(this.dataset.id);
            loadHistoryTasks(); // Reload history after deletion
        });
    });
}

function setupHistoryFilters() {
    const subjectFilter = document.getElementById('historySubject');
    const statusFilter = document.getElementById('historyStatus');
    const dateFilter = document.getElementById('historyDate');
    
    subjectFilter.addEventListener('change', filterHistory);
    statusFilter.addEventListener('change', filterHistory);
    dateFilter.addEventListener('change', filterHistory);
}

function filterHistory() {
    const subject = document.getElementById('historySubject').value;
    const status = document.getElementById('historyStatus').value;
    const date = document.getElementById('historyDate').value;
    
    const tasks = JSON.parse(localStorage.getItem('schoolTasks'));
    let filteredTasks = [...tasks];
    
    // Filter by subject
    if (subject !== 'all') {
        filteredTasks = filteredTasks.filter(task => task.subject === subject);
    }
    
    // Filter by status
    if (status !== 'all') {
        filteredTasks = filteredTasks.filter(task => {
            const dueDate = new Date(task.dueDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            if (status === 'completed') {
                return task.completed;
            } else if (status === 'pending') {
                return !task.completed && dueDate >= today;
            } else if (status === 'overdue') {
                return !task.completed && dueDate < today;
            }
            return true;
        });
    }
    
    // Filter by date (month/year)
    if (date) {
        const [year, month] = date.split('-');
        filteredTasks = filteredTasks.filter(task => {
            const taskDate = new Date(task.createdAt);
            return taskDate.getFullYear() === parseInt(year) && 
                   (taskDate.getMonth() + 1) === parseInt(month);
        });
    }
    
    // Display filtered tasks
    displayFilteredHistory(filteredTasks);
}

function displayFilteredHistory(tasks) {
    const historyContainer = document.getElementById('historyContainer');
    historyContainer.innerHTML = '';
    
    if (tasks.length === 0) {
        historyContainer.innerHTML = '<p class="no-tasks">No tasks match your filters.</p>';
        return;
    }
    
    tasks.forEach(task => {
        const dueDate = new Date(task.dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        let status = 'pending';
        if (task.completed) {
            status = 'completed';
        } else if (dueDate < today) {
            status = 'overdue';
        }
        
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        
        historyItem.innerHTML = `
            <div class="history-info">
                <h3 class="history-title">${task.name}</h3>
                <div class="history-meta">
                    <span><i class="fas fa-book"></i> ${task.subject}</span>
                    <span><i class="fas fa-calendar-day"></i> ${formatDate(task.dueDate)}</span>
                    <span><i class="fas fa-clock"></i> ${task.day}</span>
                    <span class="history-status status-${status}">${status}</span>
                </div>
            </div>
            <div class="history-actions">
                <button class="task-btn btn-delete" data-id="${task.id}">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        `;
        
        historyContainer.appendChild(historyItem);
    });
    
    // Add event listeners to delete buttons
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function() {
            deleteTask(this.dataset.id);
            filterHistory(); // Reapply filters after deletion
        });
    });
}

// Helper functions
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

function getDayOfWeek(dateString) {
    if (!dateString) return '';
    
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const date = new Date(dateString);
    return days[date.getDay()];
}

<section class="task-form">
    <h2>Tambah Tugas Baru</h2>
    <form id="taskForm">
        <div class="form-group">
            <label for="taskName">Nama Tugas</label>
            <input type="text" id="taskName" placeholder="Masukkan nama tugas" required>
        </div>
        
        <div class="form-group">
            <label for="subject">Mata Pelajaran</label>
            <select id="subject" required>
                <option value="" disabled selected>Pilih mata pelajaran</option>
                <option value="Sosiologi">Sosiologi</option>
                <option value="Matematika">Matematika</option>
                <option value="B. Inggris">B. Inggris</option>
                <option value="Sejarah">Sejarah</option>
                <option value="Kimia">Kimia</option>
                <option value="PPKn">PPKn</option>
                <option value="BK">BK</option>
                <option value="Geografi">Geografi</option>
                <option value="PAI">PAI</option>
                <option value="Ekonomi">Ekonomi</option>
                <option value="B. Indonesia">B. Indonesia</option>
                <option value="Biologi">Biologi</option>
                <option value="Fisika">Fisika</option>
                <option value="Informatika">Informatika</option>
                <option value="Bahasa Jawa">Bahasa Jawa</option>
                <option value="Seni Tari">Seni Tari</option>
            </select>
        </div>
        
        <div class="form-group">
            <label for="dueDate">Tanggal Deadline</label>
            <input type="date" id="dueDate" required>
        </div>
        
        <div class="form-group">
            <label for="priority">Prioritas</label>
            <select id="priority" required>
                <option value="Rendah">Rendah</option>
                <option value="Sedang" selected>Sedang</option>
                <option value="Tinggi">Tinggi</option>
            </select>
        </div>
        
        <div class="form-group">
            <label for="description">Deskripsi</label>
            <textarea id="description" rows="3" placeholder="Detail tugas..."></textarea>
        </div>
        
        <button type="submit" class="btn-primary">Tambah Tugas</button>
    </form>
</section>