import { signOut } from '@/auth'
import { Button } from '@/components/ui/button'

export default function AccountSuspendedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-xl bg-white p-8 shadow-sm ring-1 ring-gray-200 text-center space-y-6">
        <div className="text-6xl">⚠️</div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-gray-900">
            Account suspended
          </h1>
          <p className="text-gray-600">
            Your account has been suspended. You cannot access the platform at
            this time.
          </p>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-left">
          <p className="text-sm text-amber-800">
            If you believe this is a mistake, please contact our support team
            and reference your account email address. We will review your case
            as quickly as possible.
          </p>
        </div>
        <form
          action={async () => {
            'use server'
            await signOut({ redirectTo: '/login' })
          }}
        >
          <Button type="submit" variant="outline" className="w-full">
            Sign out
          </Button>
        </form>
      </div>
    </div>
  )
}
