export default function RoleSwitcher({ role, onRoleChange }) {
  const roles = ['operator', 'engineer', 'manager']

  return (
    <div className="inline-flex rounded-full border border-slate-700 bg-slate-900/80 p-1">
      {roles.map((item) => {
        const active = role === item
        return (
          <button
            key={item}
            onClick={() => onRoleChange(item)}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] transition ${active ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'}`}
          >
            {item}
          </button>
        )
      })}
    </div>
  )
}
