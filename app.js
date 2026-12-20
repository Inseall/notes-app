const $ = id => document.getElementById(id)
let notes = [], editing = null, available = true
const message = $('message')
try {
  notes = Notes.load(localStorage)
} catch (e) {
  available = false
  message.textContent = 'Не удалось прочитать сохранённые данные. Изменения отключены, чтобы не перезаписать их. Проверьте доступ к хранилищу браузера.'
}

function persist(next) {
  if (!available) return false
  try {
    Notes.save(localStorage, next)
    notes = next
    message.textContent = ''
    return true
  }
  catch (e) {
    message.textContent = 'Не удалось сохранить заметку. Проверьте доступность и свободное место в хранилище браузера.'
    return false
  }
}

function render() {
  const filter = $('filter'), previous = filter.value
  filter.replaceChildren(new Option('Все категории', ''))
  Array.from(new Set(notes.map(n => n.category))).sort((a, b) => a.localeCompare(b, 'ru')).forEach(c => filter.add(new Option(c, c)))
  filter.value = [...filter.options].some(o => o.value === previous) ? previous : ''
  const shown = Notes.select(notes, $('search').value, filter.value, $('sort').value, $('byStatus').value, $('byPriority').value)
  $('count').textContent = `Показано: ${shown.length} из ${notes.length}`
  $('list').replaceChildren()
  $('empty').hidden = shown.length > 0
  for (const n of shown) {
    const card = $('note-template').content.firstElementChild.cloneNode(true)
    card.querySelector('h3').textContent = n.title
    card.querySelector('.category').textContent = n.category
    card.querySelector('.body').textContent = n.description
    card.dataset.priority = n.priority
    card.querySelector('strong').textContent = n.priority + ' приоритет'
    const due = n.dueDate ? ' · Срок ' + n.dueDate.split('-').reverse().join('.') : ''
    const late = Notes.overdue(n)
    card.classList.toggle('overdue', late)
    card.querySelector('.details span').textContent = n.status + due + (late ? ' · Просрочено' : '')
    const date = card.querySelector('time')
    date.dateTime = n.updatedAt
    date.textContent = new Date(n.updatedAt).toLocaleDateString('ru-RU')
    card.querySelector('.edit').onclick = () => openForm(n)
    card.querySelector('.delete').onclick = () => {
      if (!confirm(`Удалить заметку «${n.title}»?`)) return
      const remaining = notes.filter(item => item.id !== n.id)
      if (persist(remaining)) render()
    }
    $('list').append(card)
  }
  $('new').disabled = !available
}

function openForm(note) {
  editing = note ? note.id : null
  $('form').reset()
  $('error').textContent = ''
  $('form-title').textContent = note ? 'Изменить заметку' : 'Новая заметка'
  if (note) {
    $('title').value = note.title
    $('category').value = note.category
    $('content').value = note.description
    $('priority').value = note.priority
    $('status').value = note.status
    $('dueDate').value = note.dueDate
  }
  $('dialog').showModal()
  $('title').focus()
}
$('new').onclick = () => openForm(null)
$('close').onclick = $('cancel').onclick = () => $('dialog').close()
$('form').onsubmit = event => {
  event.preventDefault()
  const fields = {
    title: $('title').value, category: $('category').value, description: $('content').value,
    dueDate: $('dueDate').value, priority: $('priority').value, status: $('status').value
  }, now = new Date().toISOString()
  try {
    const next = editing ? notes.map(n => n.id === editing ? Notes.update(n, fields, now) : n) : [...notes, Notes.create(fields, `${Date.now()}-${Math.random().toString(36).slice(2)}`, now)]
    if (persist(next)) {
      $('dialog').close()
      render()
    } else $('error').textContent = message.textContent
  } catch (e) {
    $('error').textContent = e.message
  }
}
Array.from(['search', 'filter', 'sort', 'byStatus', 'byPriority']).forEach(id => $(id).addEventListener(id === 'search' ? 'input' : 'change', render))
render()
