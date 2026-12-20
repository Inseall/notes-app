(function (root) {
  const KEY = 'coursework.notes.v1'

  const priorities = ['Высокий', 'Средний', 'Низкий']
  const statuses = ['Запланирована', 'В работе', 'Завершена']

  function validate(fields) {
    let { title, category, dueDate = '', priority = 'Средний', status = 'Запланирована' } = fields
    let content = fields.description ?? fields.content
    if (!priorities.includes(priority) || !statuses.includes(status)) throw new Error('Проверьте статус и приоритет.')
    if (dueDate !== '') {
      const date = new Date(dueDate + 'T00:00:00Z')
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dueDate) {
        throw new Error('Укажите корректную дату.')
      }
    }
    title = title.trim()
    category = category.trim()
    content = content.trim()
    if (!title) throw new Error('Введите название заметки.')
    if (title.length > 120 || category.length > 40 || content.length > 10000) {
      throw new Error('Превышена допустимая длина поля.')
    }
    return { title, category: category || 'Без категории', description: content, dueDate, priority, status }
  }

  function save(storage, notes) {
    storage.setItem(KEY, JSON.stringify(notes))
  }

  function load(storage) {
    const raw = storage.getItem(KEY)
    if (!raw) return []
    const data = JSON.parse(raw)
    const fields = ['id', 'title', 'category', 'createdAt', 'updatedAt']
    if (!Array.isArray(data) || !data.every(note => note && fields.every(field => typeof note[field] === 'string'))) {
      throw new Error('Некорректный формат данных.')
    }
    return data.map(note => {
      const { content, ...rest } = note
      return { ...rest, ...validate(note), description: note.description ?? content }
    })
  }

  function create(fields, id, now) {
    return { id, ...validate(fields), createdAt: now, updatedAt: now }
  }

  function update(note, fields, now) {
    return { ...note, ...validate(fields), updatedAt: now }
  }

  function select(notes, query, category, sort, status = '', priority = '') {
    const q = query.trim().toLocaleLowerCase('ru')
    return notes.filter(note => {
      if (status && note.status !== status) return false
      if (priority && note.priority !== priority) return false
      const matchesCategory = !category || note.category === category
      const matchesQuery = !q || [note.title, note.description, note.category]
        .some(value => value.toLocaleLowerCase('ru').includes(q))
      return matchesCategory && matchesQuery
    }).sort((a, b) => {
      if (sort === 'priority') return priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
      if (sort === 'dueDate') return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99')
      if (sort === 'title') return a.title.localeCompare(b.title, 'ru')
      if (sort === 'created') return b.createdAt.localeCompare(a.createdAt)
      return b.updatedAt.localeCompare(a.updatedAt)
    })
  }

  function overdue(note, today = new Date()) {
    const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    return Boolean(note.dueDate && note.status !== 'Завершена' && note.dueDate < localDate.toISOString().slice(0, 10))
  }

  const api = { KEY, overdue, validate, save, load, create, update, select }
  if (typeof module !== 'undefined') {
    module.exports = api
  } else {
    root.Notes = api
  }
})(globalThis)
