export default class View {
  constructor(){
    this.tasksEl = document.getElementById('tasks');
    this.taskInput = document.getElementById('taskInput');
    this.addBtn = document.getElementById('addBtn');
    this.onlineState = document.getElementById('onlineState');
    this.installBtn = document.getElementById('installBtn');
    this.tasksStats = document.getElementById('tasksStats');
    this.filterTabs = document.querySelectorAll('.filter-tab');
    this.removeHandler = () => {};
    this.toggleHandler = () => {};
    this.filterHandler = () => {};

    this.initFilterTabs();
  }

  initFilterTabs() {
    this.filterTabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        // Actualizar tabs activos
        this.filterTabs.forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        
        // Llamar handler
        if(this.filterHandler) {
          this.filterHandler(e.target.dataset.filter);
        }
      });
    });
  }

  bindAddTask(handler){
    this.addBtn.addEventListener('click', ()=>{
      this.handleAddTask(handler);
    });

    this.taskInput.addEventListener('keypress', (e) => {
      if(e.key === 'Enter') {
        this.handleAddTask(handler);
      }
    });
  }

  handleAddTask(handler) {
    const title = this.taskInput.value.trim();
    if(!title) return;

    // Recoger datos adicionales si existen
    const taskData = this.getFormData();
    
    if(this.isSimpleTask(taskData)) {
      handler(title);
    } else {
      // Enviar como objeto completo
      handler(taskData);
    }

    this.clearForm();
  }

  getFormData() {
    const descEl = document.getElementById('taskDescription');
    const dateEl = document.getElementById('taskDate');
    const catEl = document.getElementById('taskCategory');
    const priEl = document.getElementById('taskPriority');

    return {
      title: this.taskInput.value.trim(),
      description: descEl ? descEl.value.trim() : '',
      date: dateEl ? dateEl.value : '',
      category: catEl ? catEl.value.trim() : '',
      priority: priEl ? priEl.value : 'baja'
    };
  }

  isSimpleTask(taskData) {
    return !taskData.description && !taskData.date && !taskData.category && taskData.priority === 'baja';
  }

  clearForm() {
    this.taskInput.value = '';
    const descEl = document.getElementById('taskDescription');
    const dateEl = document.getElementById('taskDate');
    const catEl = document.getElementById('taskCategory');
    const priEl = document.getElementById('taskPriority');
    
    if(descEl) descEl.value = '';
    if(dateEl) dateEl.value = '';
    if(catEl) catEl.value = '';
    if(priEl) priEl.value = 'baja';
  }

  bindRemoveTask(handler){
    this.removeHandler = handler;
  }

  bindToggleTask(handler) {
    this.toggleHandler = handler;
  }

  bindFilterChange(handler) {
    this.filterHandler = handler;
  }

  render(tasks){
    if(tasks.length === 0) {
      this.renderEmptyState();
      return;
    }

    this.tasksEl.innerHTML = '';
    tasks.forEach((task, index) => {
      this.renderTask(task, index);
    });
  }

  renderTask(task, index) {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.setAttribute('data-priority', task.priority || 'baja');

    // Manejar tanto strings como objetos
    const title = typeof task === 'string' ? task : task.title;
    const isObject = typeof task === 'object';

    li.innerHTML = `
      <div class="task-content">
        ${isObject ? `
          <div class="task-checkbox ${task.completed ? 'checked' : ''}" data-task-id="${task.id}"></div>
        ` : ''}
        <div class="task-main">
          <div class="task-title">${title}</div>
          ${isObject && task.description ? `<div class="task-description">${task.description}</div>` : ''}
          ${isObject ? this.renderTaskMeta(task) : ''}
        </div>
        <div class="task-actions">
          <button class="delete-btn" data-index="${index}">🗑️</button>
        </div>
      </div>
    `;

    // Event listeners
    const deleteBtn = li.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => this.removeHandler(index));

    if(isObject) {
      const checkbox = li.querySelector('.task-checkbox');
      if(checkbox) {
        checkbox.addEventListener('click', () => this.toggleHandler(task.id));
      }
    }

    this.tasksEl.appendChild(li);
  }

  renderTaskMeta(task) {
    const meta = [];
    
    if(task.date) {
      meta.push(`<span class="task-date">📅 ${this.formatDate(task.date)}</span>`);
    }
    if(task.category) {
      meta.push(`<span class="task-category">🏷️ ${task.category}</span>`);
    }
    meta.push(`<span class="task-priority ${task.priority}">${this.formatPriority(task.priority)}</span>`);

    return meta.length ? `<div class="task-meta">${meta.join('')}</div>` : '';
  }

  formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { 
      weekday: 'short', 
      day: 'numeric', 
      month: 'short' 
    });
  }

  formatPriority(priority) {
    const priorities = {
      alta: ' Alta',
      media: ' Media',
      baja: ' Baja'
    };
    return priorities[priority] || priorities.baja;
  }

  renderEmptyState() {
    this.tasksEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <p>No tienes tareas aún. ¡Agrega tu primera tarea arriba!</p>
      </div>
    `;
  }

  updateStats(stats) {
    if(this.tasksStats) {
      const { total, pending } = stats;
      this.tasksStats.textContent = 
        `${total} tarea${total !== 1 ? 's' : ''} (${pending} pendiente${pending !== 1 ? 's' : ''})`;
    }
  }

  updateOnlineStatus(isOnline){
    if(this.onlineState) {
      this.onlineState.textContent = isOnline ? 'En línea' : 'Sin conexión';
      this.onlineState.className = isOnline ? 'online' : 'offline';
    }
  }

  showInstallPrompt(handler){
    this.installBtn.hidden = false;
    this.installBtn.addEventListener('click', handler);
  }
}