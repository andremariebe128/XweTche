import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En développement, /api est renvoyé vers le serveur d'API local (lancé par npm run dev).
// Si l'API est arrêtée, on répond par un message clair plutôt qu'une erreur réseau muette.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        configure: (proxy) => {
          proxy.on('error', (_err, _req, res) => {
            if ('writeHead' in res && !res.headersSent) {
              res.writeHead(503, { 'content-type': 'application/json' })
              res.end(JSON.stringify({ erreur: "L'API locale ne répond pas. Lancez-la avec « npm run dev » (qui démarre le site et l'API ensemble)." }))
            }
          })
        },
      },
    },
  },
})
