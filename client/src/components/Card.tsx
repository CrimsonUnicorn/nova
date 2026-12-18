import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`min-w-0 rounded-xl border border-line bg-surface p-4 sm:p-6 ${className}`}>
      {children}
    </div>
  )
}

export default Card
