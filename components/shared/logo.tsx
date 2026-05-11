import Link from 'next/link'

interface LogoProps {
  href?: string
  size?: 'sm' | 'md'
}

export function Logo({ href = '/', size = 'md' }: LogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8'
  const textSize = size === 'sm' ? 'text-sm' : 'text-[15px]'

  const mark = (
    <div className="flex items-center gap-2.5">
      <div
        className={`${iconSize} flex flex-shrink-0 items-center justify-center rounded-xl shadow-sm`}
        style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)' }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
          {/* Pencil icon */}
          <path
            d="M16.862 3.487a2.25 2.25 0 0 1 3.182 3.182L7.5 19.213l-4.5 1.125 1.125-4.5L16.862 3.487Z"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 5.5l3.5 3.5"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span className={`${textSize} font-bold tracking-tight text-gray-900`} style={{ fontFamily: 'var(--font-sans)' }}>
        Drawing Stories
      </span>
    </div>
  )

  return (
    <Link href={href} className="group" aria-label="Drawing Stories home">
      {mark}
    </Link>
  )
}