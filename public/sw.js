// Service worker de LIMPEZA.
// O service worker antigo guardava o HTML de '/' e os chunks em cache
// (cache 'ink-me-v1', sem versao). Depois de cada publicacao os hashes
// dos chunks mudam, entao o celular servia HTML velho apontando para
// chunks inexistentes e a pagina inicial quebrava no iPhone.
// Este arquivo nao cacheia nada: ao ativar, apaga TODOS os caches e
// passa a buscar tudo direto da rede. Celulares com o SW antigo
// instalado recebem este arquivo na checagem de atualizacao e se limpam.
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.map((key) => caches.delete(key)))
      await self.clients.claim()
    })(),
  )
})

// Rede direta, sem cache: nunca guardar HTML nem chunks.
self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request))
})
