import { type ButtonHTMLAttributes, forwardRef } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'ghost', size = 'sm', className = '', children, ...props }, ref) => {
    const base =
      'inline-flex items-center gap-1.5 font-medium rounded transition-colors focus:outline-none disabled:opacity-40 disabled:pointer-events-none'
    const variants = {
      default: 'bg-blue-600 hover:bg-blue-700 text-white',
      ghost: 'text-explorer-text/70 hover:bg-explorer-hover hover:text-explorer-text',
      danger: 'text-red-400 hover:bg-red-900/30 hover:text-red-300',
    }
    const sizes = {
      sm: 'px-2 py-1 text-xs',
      md: 'px-3 py-1.5 text-sm',
    }

    return (
      <button
        ref={ref}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'
