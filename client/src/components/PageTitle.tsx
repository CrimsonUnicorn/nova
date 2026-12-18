interface PageTitleProps {
  title: string
  description?: string
  className?: string
}

function PageTitle({ title, description, className = 'mb-6' }: PageTitleProps) {
  return (
    <div className={className}>
      <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-[2rem]">
        {title}
      </h1>

      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
          {description}
        </p>
      )}
    </div>
  )
}

export default PageTitle