const isValidDate = d => d instanceof Date && !isNaN(d.getTime())

const toDate = value => {
  if (!value) return null
  const d = value instanceof Date ? value : new Date(value)
  if (!isValidDate(d) || d.getFullYear() < 1900) return null
  return d
}

const dateFmt = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' })
const shortDateFmt = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' })
const dateTimeFmt = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})
const timeFmt = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' })

export const formatDate = (value, fallback = '—') => {
  const d = toDate(value)
  return d ? dateFmt.format(d) : fallback
}

export const formatShortDate = (value, fallback = '—') => {
  const d = toDate(value)
  return d ? shortDateFmt.format(d) : fallback
}

export const formatDateTime = (value, fallback = '—') => {
  const d = toDate(value)
  return d ? dateTimeFmt.format(d) : fallback
}

export const formatTime = (value, fallback = '—') => {
  const d = toDate(value)
  return d ? timeFmt.format(d) : fallback
}

export const formatNumber = (value, fallback = '۰') => {
  if (value === null || value === undefined || value === '') return fallback
  const n = Number(value)
  if (isNaN(n)) return String(value)
  return n.toLocaleString('fa-IR')
}

export const formatPrice = value => `${formatNumber(value)} تومان`

export const toInputDate = value => {
  const d = toDate(value)
  if (!d) return ''
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const toISO = value => {
  const d = toDate(Array.isArray(value) ? value[0] : value)
  return d ? d.toISOString() : undefined
}

export const fullName = obj => {
  if (!obj) return ''
  const name = obj.fullName || [obj.fName || obj.fname || obj.firstName, obj.lName || obj.lname || obj.lastName].filter(Boolean).join(' ')
  return name || obj.userName || obj.gmail || obj.email || ''
}

const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export const describeToHtml = describe => {
  if (!describe) return ''
  if (typeof describe === 'string' && describe.trim().startsWith('{')) {
    try {
      const doc = JSON.parse(describe)
      if (Array.isArray(doc.blocks)) {
        return doc.blocks
          .map(b => {
            const d = b.data || {}
            switch (b.type) {
              case 'header':
                return `<h${d.level || 3}>${d.text || ''}</h${d.level || 3}>`
              case 'list': {
                const tag = d.style === 'ordered' ? 'ol' : 'ul'
                const items = (d.items || []).map(i => `<li>${typeof i === 'string' ? i : i.content || ''}</li>`)
                return `<${tag}>${items.join('')}</${tag}>`
              }
              case 'image':
                return d.file?.url ? `<img src="${escapeHtml(d.file.url)}" alt="" />` : ''
              case 'quote':
                return `<blockquote>${d.text || ''}</blockquote>`
              case 'code':
                return `<pre>${escapeHtml(d.code || '')}</pre>`
              default:
                return `<p>${d.text || ''}</p>`
            }
          })
          .join('')
      }
    } catch (e) {
    }
  }
  return String(describe).replace(/<script[\s\S]*?<\/script>/gi, '')
}

export const describeToText = describe => {
  const html = describeToHtml(describe)
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

export const textToEditorJs = text => JSON.stringify({
    time: Date.now(),
    blocks: String(text || '')
      .split(/\n+/)
      .filter(Boolean)
      .map((t, i) => ({ id: `b${i}${Date.now().toString(36)}`, type: 'paragraph', data: { text: t } })),
    version: '2.31.7'
  })
