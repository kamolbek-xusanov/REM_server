import { create } from 'zustand'
import { authService } from '../services'
import { tokenStore } from '../lib/api'

export const useAuth = create((set) => ({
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
  async login(creds) {
    const { accessToken, user } = await authService.login(creds)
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
