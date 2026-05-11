export default function AIInsightBox({ aiSummary }) {
  if (!aiSummary) return null

  return (
    <div className="glass-panel rounded-2xl border border-sky-500/20 p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-sm font-semibold text-sky-300">AI Insight</span>
      </div>
      <p className="mb-3 text-sm leading-relaxed text-slate-200">{aiSummary.summary}</p>
      {aiSummary.actions?.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">Recommended Actions</p>
          <ol className="list-decimal space-y-1 pl-4">
            {aiSummary.actions.map((action, index) => (
              <li key={index} className="text-xs text-slate-300">{action}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
