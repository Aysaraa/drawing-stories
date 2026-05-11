export const metadata = {
  title: 'Terms of Service — Drawing Stories',
}

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="mb-2 text-3xl font-bold text-gray-900">Terms of Service</h1>
      <p className="mb-8 text-sm text-gray-400">Last updated: [REVIEW WITH COUNSEL — insert date]</p>

      <div className="prose prose-gray max-w-none space-y-8 text-sm leading-relaxed text-gray-700">
        <section>
          <h2 className="text-lg font-semibold text-gray-900">1. Acceptance</h2>
          <p>
            By creating an account or using Drawing Stories, you agree to these Terms of Service.
            If you do not agree, do not use the service.{' '}
            <strong>[REVIEW WITH COUNSEL]</strong>
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">2. Age restriction</h2>
          <p>
            Drawing Stories is intended for use by parents and guardians aged 18 or over on behalf of children in their care.
            Children must not create accounts or use the service directly without parental supervision.{' '}
            <strong>[REVIEW WITH COUNSEL — COPPA / GDPR-K parental consent requirements]</strong>
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">3. Acceptable use</h2>
          <p>You agree not to:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Upload drawings or content that is illegal, harmful, or violates any third-party rights.</li>
            <li>Attempt to reverse-engineer, scrape, or automate access to the service.</li>
            <li>Use the AI output as a substitute for professional medical, psychological, or therapeutic advice.</li>
            <li>Share your account credentials with others.</li>
            <li>Upload content that is not drawings made by children in your care.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">4. AI output disclaimer</h2>
          <p>
            The AI-generated observations, conversation starters, and stories are provided for informational and entertainment purposes only.
            They are <strong>not</strong> a clinical assessment, diagnosis, or therapeutic recommendation.
            If you have concerns about your child&apos;s wellbeing, please consult a licensed child psychologist or healthcare professional.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">5. Intellectual property</h2>
          <p>
            You retain ownership of drawings uploaded to the service.
            You grant us a limited licence to process drawings solely to provide the service to you.
            We do not use your content to train AI models.{' '}
            <strong>[REVIEW WITH COUNSEL — verify against Anthropic API terms re: training data]</strong>
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">6. Service availability</h2>
          <p>
            We aim for high availability but do not guarantee uninterrupted service.
            We may suspend accounts that violate these terms.{' '}
            <strong>[REVIEW WITH COUNSEL — SLA language, limitation of liability]</strong>
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">7. Governing law</h2>
          <p>
            <strong>[REVIEW WITH COUNSEL — insert applicable jurisdiction and dispute resolution mechanism]</strong>
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">8. Changes to terms</h2>
          <p>
            We may update these terms. Material changes will be communicated by email at least 30 days in advance.
            Continued use after that period constitutes acceptance.{' '}
            <strong>[REVIEW WITH COUNSEL]</strong>
          </p>
        </section>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
          <strong>Note:</strong> This page is a scaffold. It must be reviewed by qualified legal counsel before going live.
        </div>
      </div>
    </main>
  )
}