// Local-only HTTP smoke test. A small cookie jar substitutes for a browser.
import { randomBytes, randomUUID } from 'node:crypto'
import { createServer as http } from 'node:http'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import axios from 'axios'
import { createClient } from '../src/api/client.js'
import config from '../vite.config.js'

const requireServer = createRequire(new URL('../../server/package.json', import.meta.url))
const mongoose = requireServer('mongoose')
const uri = 'mongodb://127.0.0.1:27017/cue_test'
const email = 'cue78-' + randomUUID() + '@example.com'
const password = randomBytes(24).toString('hex')
let vite, backend, proxy, connected
let checks = 0
function check(value, label) {
  if (!value) throw new Error('Check failed: ' + label)
  checks++
}
async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return 'http://127.0.0.1:' + server.address().port
}
const close = server => server?.listening && new Promise(resolve => server.close(resolve))

async function run() {
  proxy = http()
  const origin = await listen(proxy)
  Object.assign(process.env, {
    NODE_ENV: 'test', PORT: '5000', CLIENT_URL: origin, MONGODB_URI: uri,
    JWT_SECRET: randomBytes(32).toString('hex'), CSRF_SECRET: randomBytes(32).toString('hex'),
  })
  const { default: app } = await import('../../server/src/app.js')
  const { default: env } = await import('../../server/src/config/env.js')
  check(env.isTest && env.mongodbUri === uri, 'environment')
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, autoCreate: false, autoIndex: false })
  const db = mongoose.connection
  check(db.name === 'cue_test' && db.host === '127.0.0.1' && db.port === 27017, 'database')
  connected = true
  backend = http(app)
  const target = await listen(backend)
  check(config.server.proxy['/api'] === 'http://localhost:5000', 'development proxy')
  vite = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, envFile: false,
    logLevel: 'silent', appType: 'custom', optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, watch: null, hmr: false, proxy: { '/api': target } },
  })
  proxy.on('request', vite.middlewares)
  const cookies = new Map()
  const send = async config => {
    const response = await axios({
      ...config, baseURL: origin + '/api', timeout: 12000, proxy: false,
      headers: { ...config.headers, Origin: origin, Cookie: [...cookies.values()].join('; ') },
    })
    for (const line of response.headers['set-cookie'] || []) {
      const value = line.split(';')[0]
      const key = value.split('=')[0]
      if (value.endsWith('=')) cookies.delete(key)
      else cookies.set(key, value)
    }
    return response
  }
  let client = createClient(send)
  const denied = async (fn, status) => {
    try { await fn() } catch (err) { return check(err.status === status, 'expected ' + status) }
    check(false, 'unexpected access')
  }
  await denied(() => client.get('/dashboard'), 401)
  const registered = await client.write('post', '/auth/register', { name: 'Cue Local', email, password })
  client.session(registered.user, registered.csrfToken)
  check((await client.get('/dashboard')).total === 0, 'empty workspace')
  await client.write('post', '/auth/logout')
  client.session(null)
  await denied(() => client.get('/auth/me'), 401)
  const login = await client.write('post', '/auth/login', { email, password })
  client.session(login.user, login.csrfToken)
  client = createClient(send)
  const { user } = await client.get('/auth/me')
  check(user.id === registered.user.id, 'cookie persistence')
  client.session(user, 'stale')
  const fields = { company: 'Cue Sample', role: 'Developer', employmentType: 'Internship', applicationDate: '2025-01-01' }
  const deadline = new Date(Date.now() + 3600000).toISOString()
  const item = await client.write('post', '/applications', { ...fields, deadline })
  check(item.deadlineStatus === 'upcoming' && item.deadline === deadline, 'deadline after CSRF refresh')
  const second = await client.write('post', '/applications', { ...fields, company: 'Alpha' })
  const url = '/applications/' + item._id
  const updated = await client.write('patch', url, { stage: 'Assessment', role: 'Analyst' })
  check(updated.stageHistory[1].previousStage === 'Applied' && updated.stage === 'Assessment', 'transition')
  const result = await client.get('/applications', { search: 'analyst', deadlineStatus: 'upcoming',
    employmentType: 'Internship', stage: 'Assessment' })
  check(result.pagination.total === 1 && result.items[0]._id === item._id, 'search and filters')
  const page = await client.get('/applications', { page: 2, limit: 1, sortBy: 'company', sortOrder: 'asc' })
  check(page.items[0]._id === item._id && page.pagination.totalPages === 2, 'ordered page')
  const dashboard = await client.get('/dashboard')
  check(dashboard.total === 2 && dashboard.upcomingCount === 1 && dashboard.stageCounts.Assessment === 1, 'dashboard')
  const noted = await client.write('post', url + '/notes', { content: 'Round one' })
  await client.write('delete', url + '/notes/' + noted.notes[0]._id)
  check((await client.get(url)).notes.length === 0, 'note removal')
  await denied(() => client.write('patch', url, {}), 400)
  await client.write('delete', url)
  await client.write('delete', '/applications/' + second._id)
  await denied(() => client.get(url), 404)
  check((await client.get('/dashboard')).total === 0, 'empty after deletion')
}

async function cleanup() {
  const db = mongoose.connection
  check(db.name === 'cue_test' && db.host === '127.0.0.1' && db.port === 27017, 'cleanup target')
  const users = db.collection('users')
  const apps = db.collection('applications')
  const ids = await users.distinct('_id', { email })
  const owned = { userId: { $in: ids } }
  await apps.deleteMany(owned)
  await users.deleteMany({ email, _id: { $in: ids } })
  check(!await users.countDocuments({ email }) && !await apps.countDocuments(owned), 'cleanup')
  console.log('Synthetic data cleanup verified')
}

try {
  try {
    await run()
  } finally {
    try {
      await Promise.all([close(proxy), close(backend), vite?.close()])
    } finally {
      try { if (connected) await cleanup() } finally { await mongoose.disconnect() }
    }
  }
  console.log(checks, 'integration checks passed')
} catch (error) {
  console.error(error.message?.startsWith('Check failed:') ? error.message : 'Integration failed: ' + error.name,
    error.status || error.code || '', error.stack?.split('\n').find(line => line.includes('integration.mjs'))?.trim())
  process.exitCode = 1
}
