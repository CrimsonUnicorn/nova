interface SkeletonProps {
  label: string
  className?: string
  rows?: number
}

function Skeleton({ label, className = '', rows = 1 }: SkeletonProps) {
  return (
    <div role="status" className={`space-y-3 ${className}`}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} aria-hidden="true" className="skeleton h-5 w-full" />
      ))}
    </div>
  )
}

export default Skeleton
