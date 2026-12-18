interface ProgressBarProps {
  label: string
  progress: number
  completedTasks: number
  totalTasks: number
}

function ProgressBar({ label, progress, completedTasks, totalTasks }: ProgressBarProps) {
  const valueText = `${progress}% · ${completedTasks} of ${totalTasks} tasks completed`

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={valueText}
      tabIndex={0}
      className="group relative rounded-full"
    >
      <div className="h-2 overflow-hidden rounded-full bg-subtle">
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-200"
          style={{ width: `${progress}%` }}
        />
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-full z-10 mb-2 hidden max-w-full rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink shadow-popover group-hover:block group-focus-visible:block"
      >
        {valueText}
      </span>
    </div>
  )
}

export default ProgressBar
