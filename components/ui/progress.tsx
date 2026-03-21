import * as React from "react"

export function Progress({
  value,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  value?: number
}) {
  return (
    <div
      className={`relative h-4 w-full overflow-hidden rounded-full bg-secondary ${className || ''}`}
      {...props}
    >
      <div
        className="h-full bg-primary transition-all duration-300 ease-in-out"
        style={{ width: `${value || 0}%` }}
      />
    </div>
  )
}
