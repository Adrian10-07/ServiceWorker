const CACHE_NAME = "app-cache-v2";

// archivos a cachear
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/assets/style.css",
  "/src/controllers/controller.js",
  "/src/models/model.js",
  "/src/views/view.js",
  "/manifest.json",
];

self.addEventListener("install", event => {
  console.log(`[Service Worker]  Nombre del caché: ${CACHE_NAME}`);
  
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      console.log(`[Service Worker]  Abriendo caché: ${CACHE_NAME}`);
      console.log(`[Service Worker]  Archivos a cachear:`, CORE_ASSETS);
      
      let cachedCount = 0;
      let failedCount = 0;
      
      for (const asset of CORE_ASSETS) {
        try {
          await cache.add(asset);
          cachedCount++;
          console.log(`[Service Worker]  Cacheado exitosamente: ${asset}`);
        } catch (err) {
          failedCount++;
          console.warn(`[Service Worker]  Error cacheando: ${asset}`, err);
        }
      }
      
      console.log(`[Service Worker]  Resumen de instalación:`);
      console.log(`[Service Worker]  Archivos cacheados: ${cachedCount}`);
      console.log(`[Service Worker]  Archivos fallidos: ${failedCount}`);
      console.log(`[Service Worker]  INSTALACIÓN COMPLETADA`);
    })
  );
});

//2 activar service workers
self.addEventListener("activate", event => {
  console.log(`[Service Worker]  ACTIVANDO`);
  
  event.waitUntil(
    caches.keys().then(async keys => {
      console.log(`[Service Worker]  Cachés existentes:`, keys);
      
      const deletedCaches = [];
      const promises = keys
        .filter(key => {
          const shouldDelete = key !== CACHE_NAME;
          if (shouldDelete) {
            deletedCaches.push(key);
          }
          return shouldDelete;
        })
        .map(key => {
          console.log(`[Service Worker]  Eliminando caché obsoleto: ${key}`);
          return caches.delete(key);
        });
      
      await Promise.all(promises);
      
      console.log(`[Service Worker]  Resumen de activación:`);
      console.log(`[Service Worker]  Cachés eliminados: ${deletedCaches.length}`);
      console.log(`[Service Worker]  Caché actual: ${CACHE_NAME}`);
      console.log(`[Service Worker]  ACTIVACIÓN COMPLETADA`);
      
      // Reclamar control de todas las páginas
      return self.clients.claim();
    })
  );
});


self.addEventListener("fetch", event => {
  // Excluir WebSockets de Live Server y extensiones del navegador
  if (event.request.url.includes("/ws") || 
      event.request.url.startsWith("chrome-extension://") ||
      event.request.url.startsWith("moz-extension://")) {
    return;
  }

  console.log(`[Service Worker]  Interceptando: ${event.request.method} ${event.request.url}`);
  
  event.respondWith(
    caches.match(event.request).then(response => {
      if (response) {
        console.log(`[Service Worker]  Servido desde caché: ${event.request.url}`);
        return response;
      }
      
      console.log(`[Service Worker]  No en caché, obteniendo de red: ${event.request.url}`);
      
      return fetch(event.request).then(networkResponse => {
        // Verificar si la respuesta es válida
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          console.log(`[Service Worker]  Respuesta de red inválida: ${event.request.url}`);
          return networkResponse;
        }
        
        // Clonar la respuesta porque solo se puede usar una vez
        const responseToCache = networkResponse.clone();
        
        // Cachear dinámicamente recursos nuevos
        caches.open(CACHE_NAME).then(cache => {
          console.log(`[Service Worker]  Cacheando : ${event.request.url}`);
          cache.put(event.request, responseToCache);
        });
        
        console.log(`[Service Worker]  Servido desde red: ${event.request.url}`);
        return networkResponse;
      }).catch(error => {
        console.error(`[Service Worker]  Error de red para: ${event.request.url}`, error);
        
        // Respuesta offline
        if (event.request.destination === 'document') {
          return caches.match('/index.html').then(cachedResponse => {
            if (cachedResponse) {
              console.log(`[Service Worker]  Sirviendo página offline: index.html`);
              return cachedResponse;
            }
            return new Response("Aplicación offline - Sin conexión", { 
              status: 503, 
              statusText: "Service Unavailable",
              headers: { "Content-Type": "text/plain" }
            });
          });
        }
        
        return new Response("Recurso no disponible offline", { 
          status: 503, 
          statusText: "Service Unavailable" 
        });
      });
    })
  );
});

//4 actualizaciones de cache
self.addEventListener("message", event => {
  console.log(`[Service Worker]  Mensaje recibido:`, event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    console.log(`[Service Worker]  Saltando espera por solicitud del cliente`);
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_CACHE_INFO') {
    caches.keys().then(keys => {
      event.ports[0].postMessage({
        caches: keys,
        currentCache: CACHE_NAME,
        version: CACHE_VERSION
      });
    });
  }
});

//5 NOTIFICACIONES PUSH
// {   "title": "prueba",   "body": "Mensaje push de prueba" }
self.addEventListener("push", event => {
  console.log("[Service Worker] Push recibido:", event);

  const data = event.data ? event.data.json() : { title: "TaskFlow", body: "Tienes nuevas notificaciones" };

  const options = {
    body: data.body,
    icon: "/assets/icon1.png",
    badge: "/assets/icon2.png",
    data: data.url || "/",
    actions: [
      { action: "open", title: "Abrir App" },
      { action: "dismiss", title: "Cerrar" }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Manejo notificación
self.addEventListener("notificationclick", event => {
  console.log("[Service Worker] Notificación clickeada:", event);

  event.notification.close();

  if (event.action === "open") {
    event.waitUntil(
      clients.openWindow(event.notification.data)
    );
  }
});

//6 BACKGROUND SYNC
self.addEventListener("sync", event => {
  console.log("[Service Worker] Evento de Sync:", event.tag);
  if (event.tag === "sync-tasks") {
    event.waitUntil(syncTasksWithServer());
  }
});

async function syncTasksWithServer() {
  console.log("[Service Worker] Sincronizando tareas...");
  return fetch("/api/sync", {
    method: "POST",
    body: JSON.stringify({ tareas: ["Tarea offline de ejemplo"] }),
    headers: { "Content-Type": "application/json" }
  }).then(res => {
    console.log("[Service Worker] Tareas sincronizadas con éxito");
    return res;
  }).catch(err => {
    console.error("[Service Worker] Error al sincronizar tareas:", err);
  });
}
