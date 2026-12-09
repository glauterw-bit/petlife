'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { PawPrint, Camera, Syringe, Send, Check, ArrowRight, X, Sparkles } from 'lucide-react'
import type { Pet } from '@/lib/api'
import { useT } from '@/contexts/LocaleContext'
import { haptic } from '@/lib/feedback'

/**
 * Guia de primeiros passos — ativação do usuário novo.
 *
 * Aparece SÓ enquanto há passos pendentes (e some sozinho quando tudo é feito
 * ou o usuário fecha). Cada passo leva direto pra ação de maior valor, que é
 * o que revela o "aha" do app e cria o hábito cedo (retenção).
 *
 * O último passo é ENVIAR a carteirinha (não mais o passeio): é o uso que
 * resolve um problema real do tutor e leva o app a quem recebe o link.
 * "Concluído" vem da marca local gravada pelo "Enviar para…" (lib/cardLink).
 *
 * Sem nenhuma vacina (`hasVaccine` false) o guia vira uma só ação grande,
 * "Registrar a 1ª vacina", logo abaixo do cartão do pet; nesse estado ele não
 * pode ser dispensado (a tela inicial fica sem o resto até a 1ª vacina).
 */

const DISMISS_KEY = 'petlife_onboarding_v1_dismissed'

interface Step {
  key: string
  done: boolean
  label: string
  desc: string
  href: string | null
  icon: React.ReactNode
}

export function OnboardingChecklist({
  pet,
  hasVaccine,
  hasSent,
  firstName,
}: {
  pet: Pet
  hasVaccine: boolean
  /** Já enviou/compartilhou a carteirinha neste aparelho (cardSentBefore). */
  hasSent: boolean
  firstName?: string
}) {
  const t = useT()
  const [dismissed, setDismissed] = useState<boolean | null>(null) // null = ainda não hidratou

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === '1')
    } catch {
      setDismissed(false)
    }
  }, [])

  const steps: Step[] = [
    {
      key: 'pet',
      done: true,
      label: t('onb.step.pet'),
      desc: t('onb.step.petDone'),
      href: null,
      icon: <PawPrint className="w-4 h-4" />,
    },
    {
      key: 'photo',
      done: !!pet.photo_url,
      label: pet.name ? t('onb.step.photo', { name: pet.name }) : t('g.onb.photoNoName'),
      desc: t(pet.gender === 'male' ? 'home2.photoDesc.m' : pet.gender === 'female' ? 'home2.photoDesc.f' : 'home2.photoDesc.n'),
      href: `/pets/${pet.id}`,
      icon: <Camera className="w-4 h-4" />,
    },
    {
      key: 'vaccine',
      done: hasVaccine,
      label: t('onb.step.vaccine'),
      desc: t('onb.step.vaccineDesc'),
      // Tela rápida (2 datas ou foto da carteirinha), não a câmera direto
      href: `/health/vaccines?novo=1&pet=${pet.id}`,
      icon: <Syringe className="w-4 h-4" />,
    },
    {
      key: 'send',
      done: hasSent,
      label: t('onb.step.send'),
      desc: t('onb.step.sendDesc'),
      href: `/health/vaccines/carteirinha/${pet.id}`,
      icon: <Send className="w-4 h-4" />,
    },
  ]

  const doneCount = steps.filter(s => s.done).length
  const total = steps.length
  const pct = Math.round((doneCount / total) * 100)
  const allDone = doneCount === total

  // Ainda hidratando → não mostra.
  if (dismissed === null) return null

  // Antes da 1ª vacina: uma ação só, grande (mesmo que o guia tenha sido fechado).
  if (!hasVaccine) {
    const first = steps[2]
    return (
      <div className="relative rounded-3xl border tone-brand-bg p-5 mb-6 overflow-hidden">
        <div
          className="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full bg-primary-400 opacity-[0.10] blur-3xl"
          aria-hidden
        />
        <div className="relative">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-primary-700 dark:text-primary-300 shrink-0" aria-hidden />
            <h2 className="font-display text-base font-bold text-surface-900 dark:text-white">
              {t('onb.title', { name: firstName ? `, ${firstName}` : '' })}
            </h2>
          </div>
          <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">{t('onb.first.sub')}</p>
          <Link
            href={first.href ?? '/health/vaccines'}
            onClick={() => haptic('tap')}
            className="pressable mt-4 flex items-center justify-center gap-2.5 w-full min-h-[56px] rounded-2xl bg-primary-700 text-white dark:bg-primary-500 dark:text-surface-950 font-display text-base font-extrabold px-4 shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <Syringe className="w-5 h-5" aria-hidden />
            {first.label}
          </Link>
        </div>
      </div>
    )
  }

  // Já concluiu tudo, ou usuário fechou → não mostra.
  if (dismissed || allDone) return null

  function dismiss() {
    try { localStorage.setItem(DISMISS_KEY, '1') } catch {}
    setDismissed(true)
  }

  return (
    <div className="relative rounded-2xl border tone-brand-bg p-4 mb-6 overflow-hidden">
      <div
        className="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full bg-primary-400 opacity-[0.10] blur-3xl"
        aria-hidden
      />

      <div className="relative flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-primary-700 dark:text-primary-300 shrink-0" aria-hidden />
            <h2 className="font-display text-base font-bold text-surface-900 dark:text-white truncate">
              {t('onb.title', { name: firstName ? `, ${firstName}` : '' })}
            </h2>
          </div>
          <p className="text-xs text-surface-600 dark:text-surface-300 mt-0.5">
            {t('onb.progress', { done: doneCount, total })}
          </p>
        </div>
        <button
          onClick={dismiss}
          aria-label={t('onb.dismiss')}
          className="tap-target min-w-[44px] min-h-[44px] -mt-2 -mr-2 rounded-lg text-surface-500 hover:text-surface-700 dark:hover:text-surface-200 hover:bg-white/60 dark:hover:bg-surface-700/60 flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" aria-hidden />
        </button>
      </div>

      {/* barra de progresso */}
      <div className="relative h-1.5 bg-white/70 dark:bg-surface-700 rounded-full overflow-hidden mb-4">
        <div
          className="h-full rounded-full bg-primary-600 dark:bg-primary-400 transition-[width] duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* passos */}
      <div className="relative space-y-2">
        {/* Só os passos pendentes — o progresso já mostra o que foi feito. */}
        {steps.filter(s => !s.done).map(step => {
          const inner = (
            <>
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition ${
                  step.done
                    ? 'bg-primary-700 text-white dark:bg-primary-500 dark:text-surface-950'
                    : 'bg-white dark:bg-surface-700 text-primary-600 dark:text-primary-300 border border-primary-100 dark:border-surface-600'
                }`}
              >
                {step.done ? <Check className="w-4 h-4" /> : step.icon}
              </span>
              <div className="flex-1 min-w-0">
                <div
                  className={`text-sm font-semibold leading-snug ${
                    step.done
                      ? 'text-surface-500 dark:text-surface-400 line-through'
                      : 'text-surface-900 dark:text-white'
                  }`}
                >
                  {step.label}
                </div>
                {!step.done && (
                  <div className="text-xs text-surface-600 dark:text-surface-300 leading-snug">{step.desc}</div>
                )}
              </div>
              {!step.done && step.href && (
                <ArrowRight className="w-4 h-4 text-primary-700 dark:text-primary-300 shrink-0 group-hover:translate-x-0.5 transition" />
              )}
            </>
          )

          const base = 'flex items-center gap-3 rounded-2xl p-2.5'

          if (step.done || !step.href) {
            return (
              <div key={step.key} className={base}>
                {inner}
              </div>
            )
          }
          return (
            <Link
              key={step.key}
              href={step.href}
              className={`group pressable-row ${base} bg-white/70 dark:bg-surface-900/60 hover:bg-white dark:hover:bg-surface-900 min-h-[44px]`}
            >
              {inner}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
