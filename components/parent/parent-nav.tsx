import Link from 'next/link'
import { auth } from '@/auth'
import { Logo } from '@/components/shared/logo'
import { buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { SignOutButton } from '@/components/shared/sign-out-button'
import { PencilRuler } from 'lucide-react'
import { cn } from '@/lib/utils'

export async function ParentNav() {
  const session = await auth()
  const user = session?.user
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U'

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo href="/" />

        <nav className="flex items-center gap-4">
          <Link
            href="/parent"
            className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
          >
            Dashboard
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger
              className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
              aria-label="Account menu"
            >
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <div className="px-3 py-2 text-sm">
                <p className="font-medium text-gray-900 truncate">{user?.name ?? 'Account'}</p>
                <p className="text-gray-500 truncate text-xs">{user?.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href="/account/usage" />}>
                Usage
              </DropdownMenuItem>
              {user?.role === 'admin' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<Link href="/admin" />}>
                    Admin Panel
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<div />}>
                <SignOutButton />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>
      </div>
    </header>
  )
}