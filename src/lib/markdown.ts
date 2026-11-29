import { Marked } from 'marked'

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// HTML digitado no texto aparece como texto (nunca vira código na página)
const marked = new Marked({
  gfm: true,
  breaks: true,
  async: false,
  renderer: {
    html({ text }) {
      return escapeHtml(text)
    },
  },
})

/** Converte o texto formatado (Markdown) em HTML seguro para a página */
export function markdownToHtml(source?: string) {
  if (!source?.trim()) return ''
  const html = marked.parse(source.trim()) as string
  return html
    .replace(/<a href="(?!https?:|mailto:|tel:|\/|#)[^"]*"/g, '<a href="#"')
    .replace(/<a href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"')
}
