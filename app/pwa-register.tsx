'use client'

import { useEffect } from 'react'

// O service worker antigo guardava o HTML da pagina inicial em cache.
// Depois de cada publicacao os hashes dos chunks mudam, entao o celular
// servia HTML velho apontando para chunks que nao existem mais e a
// pagina quebrava ("This page couldn't load" no iPhone).
// Por isso nao registramos mais nenhum service worker: na inicializacao
// desregistramos os existentes e apagamos todos os caches.
export function PwaRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister())),
        )
        .catch(() => undefined)
    }
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .catch(() => undefined)
    }
  }, [])
  return null
}
