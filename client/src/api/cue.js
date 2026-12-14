import { api } from './client.js'

export const cue = {
  dashboard: signal => api.get('/dashboard', undefined, signal),
  list: (query, signal) => api.get('/applications', query, signal),
  detail: (id, signal) => api.get('/applications/' + id, undefined, signal),
  create: fields => api.write('post', '/applications', fields),
  update: (id, fields) => api.write('patch', '/applications/' + id, fields),
  remove: id => api.write('delete', '/applications/' + id),
  note: (id, content) => api.write('post', '/applications/' + id + '/notes', { content }),
  removeNote: (id, note) => api.write('delete', '/applications/' + id + '/notes/' + note),
}
