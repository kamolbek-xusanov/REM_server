import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { useT } from '../i18n'
import { useAuth } from '../store/auth'
import { authService } from '../services'
import { parseError } from '../lib/api'
import { Field, Spinner, toast, useErrMsg } from '../components/ui'
import { Logo, VillaArt } from '../components/art'
import Switchers from '../components/Switchers'

function AuthShell({ title, sub, children, foot }) {
  const t = useT()
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink-900 lg:block">
        <VillaArt className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/30 to-ink-950/50" />
        <Link to="/" className="absolute left-10 top-8" aria-label="Home">
          <Logo width={200} />
        </Link>
        <p className="absolute bottom-12 left-10 right-10 max-w-md font-serif text-5xl font-semibold leading-tight text-white">
          {t('a.tag')}
        </p>
      </div>
      <div className="relative grid place-items-center px-4 py-10">
        <div className="absolute right-4 top-4">
          <Switchers />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <Link to="/" className="mb-6 flex justify-center lg:hidden">
            <Logo chip width={150} />
          </Link>
          <div className="card rounded-xl3 p-7 sm:p-9">
            <h1 className="text-center text-4xl font-bold">{title}</h1>
            <p className="mb-6 mt-1 text-center text-sm text-slate2-500">{sub}</p>
            {children}
            <p className="mt-6 text-center text-sm text-slate2-500">{foot}</p>
          </div>
          <Link to="/" className="link-u mx-auto mt-5 flex w-fit items-center gap-1.5 text-sm">
            <ArrowLeft size={15} />
            {t('nav.home')}
          </Link>
        </motion.div>
      </div>
    </div>
  )
}
function PasswordInput({ reg, error, label, auto = 'current-password' }) {
  const t = useT()
  const [show, setShow] = useState(false)
  return (
    <Field label={label} error={error}>
      <div className="relative">
        <input type={show ? 'text' : 'password'} autoComplete={auto} className="input pr-12" {...reg} />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? t('a.hide') : t('a.show')}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate2-400 hover:text-fg"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </Field>
  )
}
export function Login() {
  const t = useT()
  const nav = useNavigate()
  const from = useLocation().state?.from
  const login = useAuth((s) => s.login)
  const errMsg = useErrMsg()
  const [err, setErr] = useState('')
  const schema = z.object({ email: z.string().email(t('v.email')), password: z.string().min(1, t('v.req')) })
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })
  const onSubmit = async (v) => {
    setErr('')
    try {
      const u = await login(v)
      toast('success', t('a.welcome'))
      nav(from || (u.role === 'ADMIN' ? '/admin' : '/dashboard'), { replace: true })
    } catch (e) {
      setErr(parseError(e).status === 401 ? t('a.badCreds') : errMsg(e))
    }
  }
  return (
    <AuthShell
      title={t('a.loginT')}
      sub={t('a.loginS')}
      foot={
        <>
          {t('a.noAcc')}{' '}
          <Link to="/register" state={{ from }} className="link-u text-accent">
            {t('nav.register')}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label={t('a.email')} error={errors.email?.message}>
          <input type="email" autoComplete="email" className="input" {...register('email')} />
        </Field>
        <PasswordInput label={t('a.pass')} reg={register('password')} error={errors.password?.message} />
        {err && (
          <p role="alert" className="rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-badfg">
            {err}
          </p>
        )}
        <button className="btn-wine btn-nav w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner size={16} />}
          {t('nav.login')}
        </button>
      </form>
    </AuthShell>
  )
}
export function Register() {
  const t = useT()
  const nav = useNavigate()
  const from = useLocation().state?.from
  const login = useAuth((s) => s.login)
  const errMsg = useErrMsg()
  const [err, setErr] = useState('')
  const schema = z
    .object({
      fullName: z.string().trim().min(1, t('v.req')),
      email: z.string().email(t('v.email')),
      phone: z.string().optional(),
      password: z.string().min(6, t('v.min6')),
      confirm: z.string(),
    })
    .refine((v) => v.password === v.confirm, { path: ['confirm'], message: t('v.match') })
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })
  const onSubmit = async (v) => {
    setErr('')
    const body = {
      fullName: v.fullName.trim(),
      email: v.email,
      password: v.password,
      ...(v.phone?.trim() && { phone: v.phone.trim() }),
    }
    try {
      await authService.register(body)
    } catch (e) {
      return setErr(parseError(e).status === 409 ? t('a.exists') : errMsg(e))
    }
    toast('success', t('a.created'))
    try {
      await login({ email: v.email, password: v.password })
      nav(from || '/dashboard', { replace: true })
    } catch {
      nav('/login', { replace: true })
    }
  }
  return (
    <AuthShell
      title={t('a.regT')}
      sub={t('a.regS')}
      foot={
        <>
          {t('a.haveAcc')}{' '}
          <Link to="/login" state={{ from }} className="link-u text-accent">
            {t('nav.login')}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label={t('a.name')} error={errors.fullName?.message}>
          <input autoComplete="name" className="input" {...register('fullName')} />
        </Field>
        <Field label={t('a.email')} error={errors.email?.message}>
          <input type="email" autoComplete="email" className="input" {...register('email')} />
        </Field>
        <Field label={t('a.phone')}>
          <input
            inputMode="tel"
            autoComplete="tel"
            placeholder="+998 90 123 45 67"
            className="input"
            {...register('phone')}
          />
        </Field>
        <PasswordInput
          label={t('a.pass')}
          auto="new-password"
          reg={register('password')}
          error={errors.password?.message}
        />
        <PasswordInput
          label={t('a.confirm')}
          auto="new-password"
          reg={register('confirm')}
          error={errors.confirm?.message}
        />
        {err && (
          <p role="alert" className="rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-badfg">
            {err}
          </p>
        )}
        <button className="btn-wine btn-nav w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner size={16} />}
          {t('nav.register')}
        </button>
      </form>
    </AuthShell>
  )
}
