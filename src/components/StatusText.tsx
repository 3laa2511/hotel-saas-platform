import { AlertTriangle, Check, Clock, MinusCircle, Wrench } from 'lucide-react';
import { labelFor } from '../i18n/translations';
import type { Locale } from '../types/domain';

interface StatusTextProps {
  status: string;
  locale: Locale;
}

export function StatusText({ status, locale }: StatusTextProps) {
  const text = labelFor(status, locale);

  let tone = 'text-neutral-700 dark:text-neutral-300';
  let Icon = Clock;

  switch (status) {
    case 'confirmed':
    case 'checked_in':
    case 'active':
    case 'clean':
    case 'clear':
    case 'collected':
    case 'resolved':
    case 'completed':
    case 'settled':
    case 'waived_rollout':
    case 'active_contract':
      tone = 'text-emerald-700 dark:text-emerald-400';
      Icon = Check;
      break;
    case 'hold':
    case 'inspection':
    case 'in_progress':
    case 'accepted':
    case 'pending':
    case 'pending_verification':
    case 'active_trial':
    case 'grace_period':
      tone = 'text-amber-700 dark:text-amber-400';
      Icon = Clock;
      break;
    case 'reported':
    case 'dirty':
    case 'reclean_required':
    case 'out_of_service':
      tone = 'text-amber-800 dark:text-amber-300';
      Icon = Wrench;
      break;
    case 'cancelled':
    case 'expired':
    case 'rejected':
    case 'closed':
    case 'no_show':
    case 'reversed':
      tone = 'text-rose-700 dark:text-rose-400';
      Icon = status === 'closed' ? MinusCircle : AlertTriangle;
      break;
    case 'occupied':
      tone = 'text-sky-700 dark:text-sky-400';
      Icon = Check;
      break;
    case 'vacant':
      tone = 'text-neutral-600 dark:text-neutral-400';
      Icon = MinusCircle;
      break;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${tone}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
