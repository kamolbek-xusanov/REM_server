import { create } from 'zustand'
import { authService } from '../services'
import { tokenStore } from '../lib/api'

export const useAuth = create((set, get) => ({
  user: null,
  ready: !tokenStore.get(),
  async bootstrap() {
    if (!tokenStore.get()) return set({ ready: true })
    try {
      set({ user: await authService.me(), ready: true })
    } catch {
      tokenStore.clear()
      set({ user: null, ready: true })
    }
  },
  login: (creds) => get().startSession(authService.login(creds)),
  loginWithGoogle: (data) => get().startSession(authService.google(data)),
  async startSession(request) {
    const { accessToken, user } = await request
    tokenStore.set(accessToken)
    set({ user })
    return user
  },
  logout() {
    tokenStore.clear()
    set({ user: null })
  },
  setUser: (user) => set({ user }),
}))
