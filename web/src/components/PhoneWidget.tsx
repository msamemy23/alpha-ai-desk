'use client'
import { useEffect, useRef, useState } from 'react'
import type { TelnyxRTC } from '@telnyx/webrtc'
import { deskNotification, type DeskCall, type DeskState } from '@/lib/desk-phone'
import Icon from '@/components/Icon'

type CallStatus = 'connecting' | 'calling' | 'active' | 'ended' | 'error'

interface PhoneCallDetail {
  number: string
  name?: string
}

// Lamp colour for each call state: calling amber, active green, ended grey, error red.
const STATUS_LAMP: Record<CallStatus, string> = {
  connecting: 'lamp-amber',
  calling:    'lamp-amber',
  active:     'lamp-green',
  ended:      'lamp-off',
  error:      'lamp-red',
}

const STATUS_LABEL: Record<CallStatus, string> = {
  connecting: 'Connecting',
  calling:    'Calling',
  active:     'Active',
  ended:      'Call ended',
  error:      'Call failed',
}

/** Normalize any US number to E.164: +12819008141 */
function toE164(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (raw.startsWith('+')) return raw  // already E.164
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`
  if (digits.length === 10) return `+1${digits}`
  return raw  // leave as-is if we can't normalize
}

/** Display only: +17135550142 becomes (713) 555-0142. Anything else is shown as given. */
function prettyNumber(raw: string): string {
  const m = raw.match(/^\+1(\d{3})(\d{3})(\d{4})$/)
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : raw
}

/**
 * The floating call panel. Pure presentation: it only knows the call state it
 * is given and which handlers to run, so every state can be previewed on its own.
 */
export function CallPanel({
  status, timer, muted = false, number, name, detail, onMute, onHangup, onDismiss,
}: {
  status: CallStatus
  timer?: string
  muted?: boolean
  number: string
  name?: string
  detail?: string
  onMute?: () => void
  onHangup?: () => void
  onDismiss?: () => void
}) {
  const setup = status === 'connecting' || status === 'calling'
  return (
    <div
      role="region"
      aria-label="Phone call"
      aria-live="polite"
      className="no-print fixed inset-x-3 bottom-[calc(var(--tabbar-h)+env(safe-area-inset-bottom)+0.75rem)] z-[70] rounded-xl border border-line bg-bg-card p-4 text-text-primary shadow-[var(--shadow-pop)] sm:left-auto sm:right-4 sm:w-[22rem] lg:bottom-6 lg:right-6"
    >
      <div className="flex items-center gap-2.5">
        <span className={`lamp ${STATUS_LAMP[status]}`} aria-hidden="true" />
        <span className="font-bold">{STATUS_LABEL[status]}{setup ? '…' : ''}</span>
        {muted && <span className="tag tag-amber">Muted</span>}
        {timer && <span className="num ml-auto text-[1.125rem] font-bold">{timer}</span>}
      </div>

      <div className="mt-2.5 min-w-0">
        <div className="display truncate text-[1.375rem] font-bold leading-tight">{name || prettyNumber(number)}</div>
        {name && <div className="num text-[0.9375rem] text-text-secondary">{prettyNumber(number)}</div>}
      </div>

      {status === 'connecting' && !onHangup && (
        <p className="mt-3 text-[0.9375rem] text-text-secondary">{detail || 'Setting up the connection…'}</p>
      )}

      {status === 'error' && (
        <div className="mt-3">
          <p role="alert" className="text-[0.9375rem] text-red">{detail || 'Could not connect. Check that this browser can use your microphone, then try again.'}</p>
          <button type="button" className="btn btn-secondary btn-lg mt-3 w-full" onClick={onDismiss}>Dismiss</button>
        </div>
      )}

      {status !== 'ended' && status !== 'error' && onHangup && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            className={`btn btn-lg ${muted ? 'border-blue bg-blue/10 text-blue' : 'btn-secondary'}`}
            onClick={onMute}
            disabled={setup}
            aria-pressed={muted}
          >
            <Icon name="mic" className="h-5 w-5" />
            {muted ? 'Unmute' : 'Mute'}
          </button>
          <button
            type="button"
            className="btn btn-lg bg-red text-[rgb(var(--c-card))] hover:brightness-110"
            onClick={onHangup}
          >
            <Icon name="phone" className="h-5 w-5" />
            Hang up
          </button>
        </div>
      )}
    </div>
  )
}

export default function PhoneWidget() {
  const [state, setState] = useState<DeskState | null>(null)
  const [number, setNumber] = useState('')
  const [name, setName] = useState('')
  const [detail, setDetail] = useState('')
  const [muted, setMuted] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [session, setSession] = useState<{ dial?: PhoneCallDetail } | null>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const call = useRef<DeskCall | null>(null)
  const outgoing = useRef<((request: PhoneCallDetail) => void) | null>(null)
  const ringing = useRef<AudioContext | null>(null)
  const pending = useRef(false)

  useEffect(() => {
    const listen = () => {
      if (pending.current) return
      pending.current = true
      try {
        const ctx = new AudioContext()
        ringing.current = ctx
        void ctx.resume().catch(() => {})
      } catch { /* the visual ring still works */ }
      setName('Desk phone'); setNumber(''); setDetail(''); setState('connecting'); setSession({})
    }
    const dial = (event: Event) => {
      const dest = (event as CustomEvent<PhoneCallDetail>).detail
      if (!dest?.number || call.current) return
      if (outgoing.current) { outgoing.current(dest); return }
      if (pending.current) return
      pending.current = true
      setName(dest.name || ''); setNumber(toE164(dest.number)); setDetail(''); setState('connecting'); setSession({ dial: dest })
    }
    window.addEventListener('phone:listen',listen)
    window.addEventListener('phone:call',dial)
    return () => {
      window.removeEventListener('phone:listen',listen); window.removeEventListener('phone:call',dial)
      if (ringing.current) void ringing.current.close().catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (!session) return
    let live = true
    let client: TelnyxRTC | undefined
    let initialDial = session.dial
    let endTimer: ReturnType<typeof setTimeout> | undefined
    const ctl = new AbortController()
    const fail = (message: string) => { if (live) { outgoing.current = null; setDetail(message); setState('error') } }
    async function connect() {
      const response = await fetch('/api/webrtc-token' + (session?.dial ? '' : '?mode=receive'), { cache:'no-store', signal:ctl.signal })
      const data = await response.json()
      if (!response.ok || !data.token) throw Error(data.error || 'Could not register the desk phone.')
      const { TelnyxRTC: Client } = await import('@telnyx/webrtc')
      if (!live) return
      client = new Client({login_token:data.token})
      const place = (dest: PhoneCallDetail) => {
        if (!live || !client || call.current || !audio.current) return
        try {
          const n = toE164(dest.number)
          setNumber(n); setName(dest.name || ''); setMuted(false); setSeconds(0)
          call.current = client.newCall({ destinationNumber:n, callerNumber:data.fromPhone, callerName:data.shopName, audio:true, video:false, remoteElement:audio.current }) as unknown as DeskCall
          setState('calling')
        } catch { fail('Could not start the call. Check the desk microphone and Telnyx connection.') }
      }
      client.on('telnyx.ready', () => {
        if (!live) return
        outgoing.current = place
        if (initialDial) { const dest = initialDial; initialDial = undefined; place(dest) }
        else if (!call.current) setState('ready')
      })
      client.on('telnyx.notification', event => {
        const next = event.call as unknown as DeskCall | undefined
        if (!live || !next) return
        const change = deskNotification(call.current?.id,next)
        if (!change) return
        if (change === 'ended') {
          call.current = null; setMuted(false); setSeconds(0)
          if (session?.dial) {
            setState('ended')
            endTimer = setTimeout(() => { if (live) { setSession(null); setState(null); pending.current=false } },1200)
          } else { setName('Desk phone'); setNumber(''); setState('ready') }
          return
        }
        call.current = next
        if (change === 'ringing') { setName('Incoming call'); setNumber(next.options?.remoteCallerNumber || 'Private number') }
        setState(change)
      })
      client.on('telnyx.error',() => fail('Telnyx could not connect the desk phone. Check its credential and microphone permission.'))
      client.on('telnyx.socket.error',() => fail('The phone connection was lost. Reconnect the desk phone.'))
      client.on('telnyx.socket.close',() => fail('The desk phone disconnected. Reconnect to receive calls.'))
      await client.connect()
    }
    void connect().catch(e=>fail(e instanceof Error ? e.message : 'Could not connect the desk phone.'))
    return () => {
      live=false; ctl.abort(); clearTimeout(endTimer); outgoing.current=null; call.current=null
      if (client) client.disconnect()
    }
  }, [session])

  useEffect(() => {
    if (state !== 'active') return
    const timer = setInterval(() => setSeconds(s=>s+1),1000)
    return () => clearInterval(timer)
  }, [state])
  useEffect(() => {
    const ctx = ringing.current
    if (state !== 'ringing' || !ctx || ctx.state !== 'running') return
    function tone() {
      if (!ctx) return
      const osc = ctx.createOscillator(), gain = ctx.createGain()
      osc.frequency.value=640; gain.gain.value=0.05
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime+0.25)
      osc.onended=()=>{osc.disconnect();gain.disconnect()}
    }
    tone()
    const timer=setInterval(tone,2000)
    return ()=>clearInterval(timer)
  },[state])
  const close = () => {
    pending.current=false; setSession(null); setState(null); setMuted(false); setSeconds(0)
    if (ringing.current) { void ringing.current.close().catch(()=>{}); ringing.current=null }
  }
  const hangup = () => {
    if (!call.current) { close(); return }
    void Promise.resolve(call.current.hangup()).catch(()=>setDetail('Could not end the call. Disconnect the desk phone.'))
  }
  const answer = async () => {
    if (!call.current || !audio.current) return
    const target=call.current
    try {
      await target.answer({audio:true,video:false,remoteElement:audio.current})
    } catch { if (call.current === target) { setDetail('Could not answer. Check microphone permission and try again.'); setState('ringing') } }
  }
  if (!state) return null
  return <>
    <audio ref={audio} autoPlay playsInline />
    {state === 'ready' || state === 'ringing' ? (
      <section className="no-print fixed bottom-20 right-3 z-[70] max-w-sm rounded-xl border border-line bg-bg-card p-4 shadow-lg lg:bottom-6" aria-live="polite" aria-label="Desk phone">
        <p className="font-bold">{state === 'ready' ? 'Desk phone connected' : 'Incoming call · ' + prettyNumber(number)}</p>
        {detail && <p role="alert">{detail}</p>}
        <div className="mt-2 flex gap-2">{state === 'ready' ? <button className="btn btn-secondary" onClick={close}>Disconnect</button> : <>
          <button className="btn btn-primary" onClick={()=>void answer()}>Answer</button>
          <button className="btn btn-secondary" onClick={hangup}>Decline</button>
        </>}</div>
      </section>
    ) : <CallPanel status={state} number={number} name={name} detail={detail}
      timer={state==='active' ? Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0') : undefined}
      muted={muted} onMute={()=>{if (call.current) { if (muted) call.current.unmuteAudio(); else call.current.muteAudio(); setMuted(!muted) }}}
      onHangup={state==='connecting' ? undefined : hangup} onDismiss={close} />}
  </>
}
