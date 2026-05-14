export default function AIInsightBox({ aiSummary }) {
  if (!aiSummary) return null

  return (
    <div className="glass-panel-strong rounded-2xl border border-sky-500/30 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-300">AI Insight</span>
        <span className="text-[10px] text-slate-400">auto summary</span>
      </div>
      <p className="mb-3 text-sm leading-relaxed text-slate-100">{aiSummary.summary}</p>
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
