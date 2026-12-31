// src\app\(web)\auth\logout\page.tsx
'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { FiHome, FiLogIn, FiHeart } from 'react-icons/fi'
import { APP_NAME } from '@/lib/config/config'
import { getFrontendDataService } from '@/lib/frontend-data/service'
import { logout } from '@/lib/services/auth/logoutService'

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// extract searchParams logic into a child (mirrors LoginSearchParamsHandler pattern)
function LogoutSearchParamsHandler({
  onMessage,
}: {
  onMessage: (msg: string) => void
}) {
  const searchParams = useSearchParams()
  const msg = searchParams.get('msg')

  useEffect(() => {
    if (msg) {
      onMessage(decodeURIComponent(msg))
    }
  }, [msg, onMessage])

  return null
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export default function WebLogoutPage() {
  const [message, setMessage] = useState('')

  useEffect(() => {
    const svc = getFrontendDataService()
    if (svc.isSimulated) {
      svc.signOut().catch(() => {})
    } else {
      logout('distinct', 'web').catch(() => {})
    }
  }, [])

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center bg-gradient-to-br from-[#F1F6F4] via-white to-[#D6E9E3]/40 px-4 py-8">

      <Suspense fallback={null}>
        <LogoutSearchParamsHandler onMessage={setMessage} />
      </Suspense>

      <div className="max-w-md w-full bg-white rounded-2xl border border-[#D6E9E3] shadow-xl overflow-hidden text-center">

        {/* Top image / brand strip */}
        <div className="relative w-full h-40 bg-gradient-to-br from-[#193B42] to-[#0A6265] flex items-center justify-center">
          <Image
            src="/web/auth/login/loginFoto.jpg"
            alt="See you soon"
            fill
            style={{ objectFit: 'cover' }}
            className="opacity-80"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#193B42]/70 via-[#0A6265]/20 to-transparent" />
          <FiHeart className="absolute text-white text-4xl drop-shadow-lg animate-pulse" />
        </div>

        <div className="p-8 space-y-4">
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#193B42]">
            We&apos;ll Miss You!
          </h1>

          <p className="text-sm text-slate-600">
            You&apos;ve been signed out of <span className="font-semibold text-[#0A6265]">{APP_NAME}</span>.
            Thanks for spending time with us today — your progress is safe and waiting for you.
          </p>

          {message && (
            <div className="flex justify-center">
              <div className="max-w-sm w-full bg-green-50 border border-green-200 text-green-800 px-4 py-2.5 rounded-xl shadow-sm text-xs">
                {message}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-2 bg-[#FBF9F4] border border-[#245558]/40 text-[#12353B] font-semibold py-2.5 px-4 rounded-lg hover:bg-[#F4DCAE]/40 hover:scale-[1.02] transition-all duration-300"
            >
              <FiHome />
              Go Home
            </Link>

            <Link
              href="/auth/login"
              className="flex-1 inline-flex items-center justify-center gap-2 bg-[#245558] text-white font-semibold py-2.5 px-4 rounded-lg hover:bg-[#12353B] hover:scale-[1.02] transition-all duration-300"
            >
              <FiLogIn />
              Login Again
            </Link>
          </div>

          <p className="text-[11px] text-gray-400 pt-2">
            For your security, remember to close this tab on shared or public devices.
          </p>
        </div>
      </div>
    </div>
  )
}