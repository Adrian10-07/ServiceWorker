const STORAGE_KEY = 'pwa-tasks-mvc-v1';

export default class Model {
  constructor(){
    this.tasks = this.loadTasks();
    this.currentFilter = 'all';
  }

  loadTasks(){
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  saveTasks(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tasks));
  }

  //mantener compatibilidad
  addTask(task){
    // Si es string, convertir a objeto
    if(typeof task === 'string') {
      const taskObj = {
        id: Date.now(),
        title: task,
        description: '',
        date: '',
        category: '',
        priority: 'baja',
        completed: false,
        createdAt: new Date().toISOString()
      };
      this.tasks.unshift(taskObj);
    } else {
      // Si es objeto
      const taskObj = {
        id: Date.now(),
        title: task.title,
        description: task.description || '',
        date: task.date || '',
        category: task.category || '',
        priority: task.priority || 'baja',
        completed: false,
        createdAt: new Date().toISOString()
      };
      this.tasks.unshift(taskObj);
    }
    this.saveTasks();
  }

  removeTask(index){
    this.tasks.splice(index, 1);
    this.saveTasks();
  }

  toggleTask(id) {
    const task = this.tasks.find(task => task.id === id);
    if (task) {
      task.completed = !task.completed;
      this.saveTasks();
    }
  }

  getTasks(){
    return this.getFilteredTasks();
  }

  getAllTasks() {
    return this.tasks;
  }

  getFilteredTasks() {
    switch (this.currentFilter) {
      case 'pending':
        return this.tasks.filter(task => !task.completed);
      case 'completed':
        return this.tasks.filter(task => task.completed);
      case 'alta':
        return this.tasks.filter(task => task.priority === 'alta');
      default:
        return this.tasks;
    }
  }

  setFilter(filter) {
    this.currentFilter = filter;
  }

  getStats() {
    const total = this.tasks.length;
    const pending = this.tasks.filter(task => !task.completed).length;
    const completed = this.tasks.filter(task => task.completed).length;
    return { total, pending, completed };
  }
}

