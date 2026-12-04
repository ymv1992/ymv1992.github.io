import { Icon } from '../icons'

/** Tells whoever sees the trip that this plan is set and staying on. */
export function UrgentBadge({ long = false }: { long?: boolean }) {
  return (
    <span className="ml-1.5 inline-flex items-center gap-0.5 rounded-full bg-danger-soft px-1.5 py-0.5 align-[1px] text-[10px] font-semibold tracking-wide text-danger uppercase">
      <Icon name="flag" className="size-3" strokeWidth={2.5} />
      {long ? 'Urgent · staying on the trip' : 'Urgent'}
    </span>
  )
}
