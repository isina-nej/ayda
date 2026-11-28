const escapeHtml = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))

const htmlToText = html => String(html || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim()

export const describeToEditable = describe => {
  if (!describe) return ''
  if (typeof describe === 'string' && describe.trim().startsWith('{')) {
    try {
      const doc = JSON.parse(describe)
      if (Array.isArray(doc.blocks)) {
        return doc.blocks
          .map(b => {
            const d = b.data || {}
            if (b.type === 'header') return `${(d.level || 3) <= 2 ? '#' : '##'} ${htmlToText(d.text)}`
            if (b.type === 'list') return (d.items || []).map(i => `- ${htmlToText(typeof i === 'string' ? i : i?.content)}`).join('\n')
            if (b.type === 'code') return d.code || ''
            return htmlToText(d.text)
          })
          .filter(Boolean)
          .join('\n')
      }
    } catch (e) {
    }
  }
  return /<\/?[a-z][\s\S]*>/i.test(describe) ? htmlToText(String(describe).replace(/<\/(p|h\d|li|div)>/gi, '\n')) : String(describe).trim()
}

export const editableToEditorJs = text => {
  const stamp = Date.now()
  const blocks = []
  let listItems = null
  const uid = () => `${Math.random().toString(36).slice(2, 7)}${blocks.length}`

  String(text || '')
    .split(/\n/)
    .map(l => l.trim())
    .forEach(line => {
      if (/^[-*•]\s+/.test(line)) {
        if (!listItems) {
          listItems = []
          blocks.push({ id: uid(), type: 'list', data: { style: 'unordered', items: listItems } })
        }
        listItems.push(escapeHtml(line.replace(/^[-*•]\s+/, '')))
        return
      }
      listItems = null
      if (!line) return
      const header = line.match(/^(#{1,2})\s+(.*)$/)
      if (header) blocks.push({ id: uid(), type: 'header', data: { text: escapeHtml(header[2]), level: header[1].length === 1 ? 2 : 3 } })
      else blocks.push({ id: uid(), type: 'paragraph', data: { text: escapeHtml(line) } })
    })

  return JSON.stringify({ time: stamp, blocks, version: '2.31.7' })
}

export const unwrapNews = payload => payload?.detailsNewsDto || payload?.newsDto || payload?.data || payload || null

export const newsImage = n => n?.currentImageAddressTumb || n?.currentImageAddress || n?.imageAddress || null
