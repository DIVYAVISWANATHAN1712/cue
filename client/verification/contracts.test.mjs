import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createClient } from '../src/api/client.js'
import { progress, filters } from '../src/lib/applications.js'
import { localInput, deadlineValue } from '../src/lib/dates.js'

test('all 28 locked colors match', async () => {
  const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8')
  const locked = `  --color-background: #F7F7F2;
  --color-surface: #FFFFFF;
  --color-primary: #263E32;
  --color-primary-hover: #344F40;
  --color-ocean-blue: #0071E3;
  --color-indigo-violet: #4F46E5;
  --color-lavender: #F0EDFF;
  --color-sage: #DCE4D9;
  --color-sage-tint: #EDF1EA;
  --color-progress-green: #52745D;
  --color-stone: #EEEADF;
  --color-midnight: #1D1D1F;
  --color-text: #252B25;
  --color-text-secondary: #60685D;
  --color-text-muted: #747D6E;
  --color-border: #E1E4DD;
  --color-sidebar: #F0F1EB;
  --color-progress-inactive: #DDE1D9;

  --status-applied-bg: #E7F0FC;
  --status-applied-text: #0059B5;
  --status-assessment-bg: #F0EDFF;
  --status-assessment-text: #4F46E5;
  --status-interview-bg: #F5ECD9;
  --status-interview-text: #886329;
  --status-offer-bg: #DCEBDD;
  --status-offer-text: #326044;
  --status-rejected-bg: #F3E2DF;
  --status-rejected-text: #A0544C;`.split('\n').filter(Boolean)
  assert.equal(locked.length, 28)
  for (const line of locked) assert.ok(css.includes(line.trim()), line)
})

const ok = data => ({ data: { success: true, data } })
const reject = (status, code) => { throw { response: { status, data: { error: { code } } } } }

test('retry only the specific CSRF refusal and only once', async () => {
  for (const [status, code, attempts] of [[403, 'CSRF_TOKEN_INVALID', 2],
    [403, 'CSRF_ORIGIN_INVALID', 1], [500, 'CSRF_TOKEN_INVALID', 1], [409, 'CONFLICT', 1], [0, '', 1]]) {
    let writes = 0
    const client = createClient(async config => {
      if (config.url === '/auth/csrf') return ok({ csrfToken: 'second' })
      if (config.url === '/auth/me') return ok({ user: { id: 'one' } })
      writes++
      assert.equal(config.headers['X-CSRF-Token'], writes === 1 ? 'first' : 'second')
      reject(status, code)
    })
    client.session({ id: 'one' }, 'first')
    await assert.rejects(client.write('post', '/applications'), e => e.status === status)
    assert.equal(writes, attempts)
  }
})

test('never replay after an account change', async () => {
  let writes = 0
  const client = createClient(async config => {
    if (config.url === '/auth/csrf') return ok({ csrfToken: 'fresh' })
    if (config.url === '/auth/me') return ok({ user: { id: 'two' } })
    writes++
    reject(403, 'CSRF_TOKEN_INVALID')
  })
  client.session({ id: 'one' }, 'old')
  await assert.rejects(client.write('patch', '/applications/1'), /Session changed/)
  assert.equal(writes, 1)
})

test('recorded transitions, skips, corrections and rejection', () => {
  const path = (...names) => progress({ stage: names.at(-1),
    stageHistory: names.map((newStage, i) => ({ newStage, previousStage: names[i - 1] })) })
  const regular = path('Applied', 'Assessment')
  assert.ok(regular[0].done && regular[1].active && regular[1].linked)
  const skip = path('Applied', 'Interview')
  assert.ok(!skip[1].done && !skip[2].linked)
  assert.ok(!path('Applied', 'Offer', 'Assessment')[3].done)
  assert.deepEqual(path('Applied', 'Rejected').map(x => x.name), ['Applied', 'Rejected'])
})

test('query is allowlisted and local deadline instants round trip', () => {
  const params = new URLSearchParams('view=board&stage=Offer&page=0&deadlineStatus=inactive')
  assert.deepEqual(filters(params), { stage: 'Offer', page: 1, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' })
  const value = '2090-05-10T12:34'
  assert.equal(localInput(deadlineValue(value)), value)
  assert.equal(deadlineValue(''), null)
  assert.throws(() => deadlineValue('2005-01-01T12:00'))
})

test('a failed identity check cannot authorize a later submission', async () => {
  let writes = 0
  let checks = 0
  const client = createClient(async config => {
    if (config.url === '/auth/csrf') return ok({ csrfToken: 'fresh' })
    if (config.url === '/auth/me') {
      checks++
      throw new Error('offline')
    }
    writes++
    if (writes === 1) reject(403, 'CSRF_TOKEN_INVALID')
    return ok({})
  })
  client.session({ id: 'one' }, 'old')
  await assert.rejects(client.write('post', '/applications'))
  await assert.rejects(client.write('post', '/applications'))
  assert.equal(writes, 1)
  assert.equal(checks, 2)
})
