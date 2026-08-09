import { api } from './client'

export const authApi = {
  login(payload) {
    return api.post('/auth/login', payload).then((res) => res.data)
  },
  register(payload) {
    return api.post('/auth/register', payload).then((res) => res.data)
  },
  me() {
    return api.get('/auth/me').then((res) => res.data)
  },
  logout(refreshToken) {
    return api
      .post('/auth/logout', { refresh_token: refreshToken })
      .then(() => undefined)
      .catch(() => undefined)
  },
}
