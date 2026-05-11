'use client'

import { useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useCsrf } from '@/lib/hooks/use-csrf'
import { ArrowLeft, Camera, CheckCircle2, ImageIcon, RefreshCw, Sparkles, Upload } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const MAX_FILE_SIZE_MB = 10
const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp,image/heic,image/heif'

type UploadState = 'idle' | 'uploading' | 'success' | 'error'

const LOADING_STEPS = [
  { icon: '🎨', text: 'Uploading your drawing…' },
  { icon: '🌈', text: 'Processing the image…' },
  { icon: '✨', text: 'Almost there…' },
  { icon: '🔍', text: 'Saving securely…' },
]

export default function DrawPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const childId = searchParams.get('childId') ?? ''
  const csrf = useCsrf()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadState, setUploadState] = useState<UploadState>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  function processFile(file: File) {
    setErrorMessage(null)
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setErrorMessage(`File too large — please choose an image under ${MAX_FILE_SIZE_MB} MB.`)
      return
    }
    setSelectedFile(file)
    setPreview(URL.createObjectURL(file))
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) processFile(file)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) processFile(file)
  }

  async function handleUpload() {
    if (!selectedFile || !childId) return
    setErrorMessage(null)
    setUploadState('uploading')
    setStepIndex(0)

    const interval = setInterval(() => {
      setStepIndex((i) => Math.min(i + 1, LOADING_STEPS.length - 1))
    }, 3000)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('childId', childId)
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) {
        setErrorMessage(data.error ?? 'Something went wrong. Please try again.')
        setUploadState('error')
        return
      }
      setUploadState('success')
      router.push(`/parent/children/${childId}/drawings/${data.drawingId}`)
    } catch {
      setErrorMessage('Network error. Please check your connection and try again.')
      setUploadState('error')
    } finally {
      clearInterval(interval)
    }
  }

  function handleReset() {
    setSelectedFile(null)
    setPreview(null)
    setUploadState('idle')
    setErrorMessage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const isUploading = uploadState === 'uploading'
  // eslint-disable-next-line security/detect-object-injection
  const currentStep = LOADING_STEPS[stepIndex]

  return (
    <div className="mx-auto max-w-lg py-6">
      {/* Back link */}
      {childId && (
        <Link
          href={`/parent/children/${childId}`}
          className="mb-6 flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to profile
        </Link>
      )}

      {/* Card */}
      <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
        {/* Rainbow top strip */}
        <div
          className="h-1.5 w-full"
          style={{ background: 'linear-gradient(90deg,#fbbf24,#f472b6,#818cf8,#34d399)' }}
          aria-hidden="true"
        />

        <div className="p-6 sm:p-8">
          {/* ── Uploading state ── */}
          {isUploading && (
            <div className="flex flex-col items-center py-10 text-center">
              <div className="relative mb-6 flex h-24 w-24 items-center justify-center">
                {/* Spinning ring */}
                <svg className="absolute inset-0 h-full w-full animate-spin" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="44" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                  <circle
                    cx="50" cy="50" r="44" fill="none"
                    stroke="url(#grad)" strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray="138 138"
                    strokeDashoffset="100"
                  />
                  <defs>
                    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#818cf8" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="text-3xl" aria-hidden="true">{currentStep.icon}</span>
              </div>

              <p className="text-xl font-bold text-gray-900">{currentStep.text}</p>
              <p className="mt-1.5 text-sm text-gray-400">This takes about 10–30 seconds</p>

              {/* Step dots */}
              <div className="mt-6 flex gap-2">
                {LOADING_STEPS.map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      'h-2 rounded-full transition-all duration-500',
                      i <= stepIndex ? 'w-6 bg-amber-400' : 'w-2 bg-gray-200',
                    )}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── Idle / error state ── */}
          {!isUploading && (
            <>
              {/* Header */}
              <div className="mb-6 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50">
                  <ImageIcon className="h-7 w-7 text-amber-500" aria-hidden="true" />
                </div>
                <h1 className="text-2xl font-extrabold text-gray-900">Upload a drawing</h1>
                <p className="mt-1 text-sm text-gray-500">
                  Take a photo or choose an image — we&apos;ll analyze it and create a detailed report.
                </p>
              </div>

              {/* Error banner */}
              {errorMessage && (
                <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4">
                  <span className="mt-0.5 text-base" aria-hidden="true">⚠️</span>
                  <p className="text-sm text-red-700">{errorMessage}</p>
                </div>
              )}

              {/* File picker or preview */}
              {preview ? (
                <div className="mb-4 overflow-hidden rounded-2xl border border-gray-100 bg-gray-50 shadow-inner">
                  <div className="relative aspect-[4/3] w-full">
                    <Image
                      src={preview}
                      alt="Your drawing preview"
                      fill
                      className="object-contain"
                      unoptimized
                    />
                  </div>
                  <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2.5">
                    <p className="max-w-[200px] truncate text-xs text-gray-500">{selectedFile?.name}</p>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="flex items-center gap-1 text-xs font-medium text-gray-400 hover:text-gray-600"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Change
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                  onDragLeave={() => setIsDragging(false)}
                  className={cn(
                    'mb-4 flex w-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed py-14 text-center transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500',
                    isDragging
                      ? 'border-amber-400 bg-amber-50'
                      : 'border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-gray-100',
                  )}
                  aria-label="Choose a drawing to upload"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm">
                      <Upload className="h-6 w-6 text-gray-400" aria-hidden="true" />
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm">
                      <Camera className="h-6 w-6 text-gray-400" aria-hidden="true" />
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700">
                      Drop a photo or tap to browse
                    </p>
                    <p className="mt-0.5 text-xs text-gray-400">
                      JPEG, PNG, WebP, HEIC · up to {MAX_FILE_SIZE_MB} MB
                    </p>
                  </div>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_TYPES}
                capture="environment"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Drawing file input"
              />

              {/* CTA buttons */}
              {preview ? (
                <Button
                  size="lg"
                  onClick={handleUpload}
                  disabled={!childId}
                  className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-6 text-base font-bold shadow-lg shadow-amber-200/60 hover:brightness-110 active:scale-95"
                >
                  <Sparkles className="mr-2 h-5 w-5" aria-hidden="true" />
                  Upload &amp; analyze
                </Button>
              ) : (
                <Button
                  size="lg"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full rounded-2xl py-6 text-base font-bold"
                >
                  <Upload className="mr-2 h-5 w-5" aria-hidden="true" />
                  Choose drawing
                </Button>
              )}

              {!childId && (
                <p className="mt-4 text-center text-sm text-red-500">
                  No child selected — please go back and choose a child first.
                </p>
              )}

              {uploadState === 'success' && (
                <div className="mt-4 flex items-center justify-center gap-2 text-sm text-green-600">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Uploaded! Redirecting…
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}