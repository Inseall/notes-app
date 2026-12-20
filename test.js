const assert = require('node:assert/strict')
const N = require('./notes.js')
const storage = { data: {}, setItem(k, v) { this.data[k] = v }, getItem(k) { return this.data[k] ?? null } }
const a = N.create({ title: '  Учёба ', category: 'Дом', content: 'Текст' }, '1', '2026-01-01T00:00:00Z')
const b = N.create({ title: 'Работа', category: 'Дом', content: 'Идея' }, '2', '2026-02-01T00:00:00Z')
assert.equal(a.title, 'Учёба')
assert.throws(() => N.create({ title: '  ', category: '', content: '' }, '3', 'now'))
assert.equal(N.update(a, { title: 'Новая', category: '', content: '' }, 'later').category, 'Без категории')
assert.deepEqual(N.select([a, b], 'ИДЕЯ', '', 'title').map(x => x.id), ['2'])
assert.deepEqual(N.select([a, b], '', 'Дом', 'created').map(x => x.id), ['2', '1'])
assert.equal(N.select([a, b], '', 'Нет', 'title').length, 0)
N.save(storage, [a, b])
assert.deepEqual(N.load(storage), [a, b])
N.save(storage, [b])
assert.deepEqual(N.load(storage), [b])
storage.data[N.KEY] = '{'
assert.throws(() => N.load(storage))
assert.throws(() => N.save({ setItem() { throw Error('quota') } }, [a]))
const task = N.create({
  title: 'Отчёт', description: 'Сдать', category: 'Дом',
  dueDate: '2026-02-05', priority: 'Высокий', status: 'В работе'
}, '3', a.createdAt)
assert.throws(() => N.validate({ ...task, dueDate: '2026-02-30' }))
assert.equal(N.overdue(task, new Date(2026, 1, 5)), false)
assert.equal(N.overdue(task, new Date(2026, 1, 6)), true)
assert.equal(N.overdue({ ...task, status: 'Завершена' }, new Date(2026, 1, 6)), false)
assert.deepEqual(N.select([a, task], '', '', 'priority'), [task, a])
assert.deepEqual(N.select([a, task], '', '', 'dueDate'), [task, a])
assert.deepEqual(N.select([task], 'сдать', 'Дом', 'title', 'В работе', 'Высокий'), [task])
N.save(storage, [{
  id: '4', title: 'Архив', category: 'Дом', content: 'Старый текст',
  createdAt: a.createdAt, updatedAt: a.updatedAt
}])
assert.equal(N.load(storage)[0].description, 'Старый текст')
console.log('Все тесты модели пройдены.')
