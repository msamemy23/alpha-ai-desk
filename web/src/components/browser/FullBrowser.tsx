'use client'
import { useRef, useState } from 'react'
import { workspaceFrame } from '../../lib/browser/workspace.ts'

export default function FullBrowser({ url, website, canManage, loading, failed, retry }: {
  url: string | null; website?: string; canManage: boolean; loading: boolean; failed: boolean; retry: () => void
}) {
  const surface = useRef<HTMLDivElement>(null)
  const [generation, reconnect] = useState(0)
  const [notice, setNotice] = useState('')
  if (loading) return <p role="status" className="card">Checking browser access…</p>
  const frame = workspaceFrame(url, website)
  if (failed && !frame) return <div className="card"><p>Alpha could not load your browser settings.</p><button type="button" className="btn btn-secondary mt-2" onClick={retry}>Try again</button></div>
  if (!frame) return <div className="card">
    <h2 className="section-title">Full browser setup</h2>
    <p className="mt-2 text-text-secondary">{canManage ? 'Connect a hosted Chrome workspace with a private profile for each staff member to enable saved logins here.' : 'Ask the shop administrator to check your access to the full browser.'}</p>
  </div>
  return <div ref={surface} className="space-y-2 bg-bg-base">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="section-title">Shop browser</h2>
      <div className="flex gap-2">
        <button type="button" className="btn btn-secondary btn-sm" onClick={()=>{ setNotice(''); reconnect(n=>n+1) }}>Reconnect</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={async()=>{
          try {
            if (document.fullscreenElement) await document.exitFullscreen()
            else await surface.current?.requestFullscreen()
          } catch { setNotice('This device could not switch to full screen.') }
        }}>Toggle full screen</button>
      </div>
    </div>
    {notice && <p role="status">{notice}</p>}
    {failed && <p role="status">Browser settings could not refresh. <button type="button" className="underline" onClick={retry}>Try again</button></p>}
    <iframe key={generation} src={frame} title="Interactive shop Chrome browser" referrerPolicy="strict-origin"
      allow="fullscreen; clipboard-read; clipboard-write" allowFullScreen
      className="block h-[76dvh] min-h-96 w-full rounded-lg border border-border bg-bg-card" />
  </div>
}
