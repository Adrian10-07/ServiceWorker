import Model from '../models/model.js'
import View from '../views/view.js';

const model = new Model();
const view = new View();

function render(){
  const tasks = model.getTasks();
  const stats = model.getStats();
  
  view.render(tasks);
  view.updateStats(stats); // Esta línea faltaba
}

// Manejo de eventos
view.bindAddTask(task => {
  model.addTask(task);
  render();

  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    navigator.serviceWorker.ready.then(swReg => {
      return swReg.sync.register('sync-tasks')
        .then(() => console.log('[App] Sync-tasks registrado'))
        .catch(err => console.error('[App] Error registrando sync:', err));
    });
  }
});

view.bindRemoveTask(index => {
  model.removeTask(index);
  render();
});

//
view.bindToggleTask(id => {
  model.toggleTask(id);
  render();
});

view.bindFilterChange(filter => {
  model.setFilter(filter);
  render();
});

// Estado online/offline
function updateStatus(){
  view.updateOnlineStatus(navigator.onLine);
  console.log(`[App] Estado de conexión: ${navigator.onLine ? 'ONLINE' : 'OFFLINE'}`);
}
window.addEventListener('online', updateStatus);
window.addEventListener('offline', updateStatus);
updateStatus();

render();

// registro del service worker
if('serviceWorker' in navigator){
  console.log('[App] Service Worker compatible');
  
  navigator.serviceWorker.register('/sw.js').then(registration => {
    console.log('[App] Service Worker registrado exitosamente');
    console.log('[App] Detalles del registro:', {
      scope: registration.scope,
      updateViaCache: registration.updateViaCache
    });
    
    // Escuchar actualizaciones
    registration.addEventListener('updatefound', () => {
      console.log('[App] Nueva versión del Service Worker encontrada');
      const newWorker = registration.installing;
      
      newWorker.addEventListener('statechange', () => {
        console.log(`[App] Estado del Service Worker: ${newWorker.state}`);
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          console.log('[App] Nueva versión disponible. Recarga para actualizar.');
        }
      });
    });
    
  }).catch(error => {
    console.error('[App] Error registrando Service Worker:', error);
  });
  
  // Logs estado del Service Worker
  navigator.serviceWorker.ready.then(registration => {
    console.log('[App] Service Worker listo');
    console.log('[App] Service Worker activo:', registration.active);
    
    //debug
    if (registration.active) {
      console.log('[App] Estado del Service Worker:', registration.active.state);
      console.log('[App] Script URL:', registration.active.scriptURL);
    }
  });
  
  // Escuchar mensajes del Service Worker
  navigator.serviceWorker.addEventListener('message', event => {
    console.log('[App] Mensaje del Service Worker:', event.data);
  });
  
} else {
  console.warn('[App] Service Worker NO compatible en este navegador');
}

// Manejo instalación PWA
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e)=>{
  console.log('[PWA] Evento de instalación detectado');
  e.preventDefault();
  deferredPrompt = e;
  
  view.showInstallPrompt(async ()=>{
    console.log('[PWA] Usuario inició instalación');
    deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    console.log(`[PWA] Resultado de instalación: ${outcome}`);
    deferredPrompt = null;
  });
});

// Log cuando la app se instala
window.addEventListener('appinstalled', () => {
  console.log('[PWA] PWA instalada exitosamente');
});

//DEBUG
window.swDebug = {
  // Obtener información del caché
  getCacheInfo: async () => {
    const caches = await window.caches.keys();
    console.log('Cachés disponibles:', caches);
    return caches;
  },
  
  // Limpiar todos los cachés
  clearCaches: async () => {
    const caches = await window.caches.keys();
    await Promise.all(caches.map(cache => window.caches.delete(cache)));
    console.log('Todos los cachés eliminados');
  },
  
  // Información del Service Worker
  getSwInfo: () => {
    console.log('Service Worker info:', {
      controller: navigator.serviceWorker.controller,
      ready: navigator.serviceWorker.ready
    });
  }
};

async function askNotificationPermission() {
  const permission = await Notification.requestPermission();
  console.log(`[PWA] Permiso notificaciones: ${permission}`);
}

askNotificationPermission();