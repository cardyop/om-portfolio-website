import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { portfolio } from './src/data/portfolio'

const escape = (text: string) => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)

/** Writes your name into the page itself, so search engines, shared links and slow connections see it straight away. */
const details = (): Plugin => ({
  name: 'portfolio-details',
  transformIndexHtml(html) {
    const { name, role, intro, siteUrl } = portfolio, title = role ? `${name}, ${role}` : name, site = siteUrl.replace(/\/$/, '')
    const tags = [
      `<title>${escape(title)}</title>`, `<meta name="description" content="${escape(intro || title)}" />`,
      `<meta property="og:type" content="website" />`, `<meta property="og:title" content="${escape(title)}" />`, `<meta property="og:description" content="${escape(intro || title)}" />`,
      `<meta property="og:image" content="${site}/share.jpg" />`, `<meta property="og:image:width" content="1200" />`, `<meta property="og:image:height" content="630" />`,
      `<meta name="twitter:card" content="summary_large_image" />`, ...(site ? [`<meta property="og:url" content="${site}/" />`, `<link rel="canonical" href="${site}/" />`] : []),
    ].join('\n    ')
    const first = `<div style="position:fixed;left:1.5rem;bottom:2rem;font:800 2.5rem/1 system-ui,sans-serif">${escape(name)}<p style="font:400 1rem/1.5 system-ui,sans-serif;margin:.5rem 0 0">${escape(role || intro)}</p></div>`
    return html.replace('<!-- details -->', tags).replace('<!-- first view -->', first)
  },
})

// Relative paths, so the site works from any folder, such as cardyop.github.io/om-portfolio-website/
export default defineConfig({ base: './', plugins: [react(), tailwindcss(), details()], build: { chunkSizeWarningLimit: 1500 } })
