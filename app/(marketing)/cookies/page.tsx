export const metadata = {
  title: 'Cookie Policy — Drawing Stories',
}

export default function CookiesPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="mb-2 text-3xl font-bold text-gray-900">Cookie Policy</h1>
      <p className="mb-8 text-sm text-gray-400">Last updated: [REVIEW WITH COUNSEL — insert date]</p>

      <div className="prose prose-gray max-w-none space-y-8 text-sm leading-relaxed text-gray-700">
        <section>
          <h2 className="text-lg font-semibold text-gray-900">Cookies we use</h2>
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Purpose</th>
                  <th className="px-4 py-3">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="px-4 py-3 font-mono text-xs">next-auth.session-token</td>
                  <td className="px-4 py-3 text-xs font-medium text-blue-700">Essential</td>
                  <td className="px-4 py-3 text-xs">Maintains your authentication session</td>
                  <td className="px-4 py-3 text-xs">Session / 30 days</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono text-xs">next-auth.csrf-token</td>
                  <td className="px-4 py-3 text-xs font-medium text-blue-700">Essential</td>
                  <td className="px-4 py-3 text-xs">Protects against cross-site request forgery</td>
                  <td className="px-4 py-3 text-xs">Session</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono text-xs">__csrf</td>
                  <td className="px-4 py-3 text-xs font-medium text-blue-700">Essential</td>
                  <td className="px-4 py-3 text-xs">Double-submit CSRF protection for API requests</td>
                  <td className="px-4 py-3 text-xs">1 hour</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            We use only essential cookies required for the service to function. We do not use advertising, tracking, or analytics cookies.{' '}
            <strong>[REVIEW WITH COUNSEL — if analytics are added later, update this page and the consent banner]</strong>
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">Managing cookies</h2>
          <p>
            Essential cookies cannot be disabled without breaking the service (you would not be able to log in).
            You can clear all cookies via your browser settings, which will sign you out.
          </p>
          <p className="mt-2">
            <strong>[REVIEW WITH COUNSEL — PECR / ePrivacy Directive consent requirements for essential vs non-essential cookies]</strong>
          </p>
        </section>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
          <strong>Note:</strong> This page is a scaffold. Review with legal counsel before going live.
        </div>
      </div>
    </main>
  )
}