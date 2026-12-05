/** Resolve a missing Call Control ID using only the assigned shop number and Telnyx's read APIs. */
export async function callingConnection(config: { telnyx_api_key?: string | null; telnyx_phone_number?: string | null; telnyx_connection_id?: string | null }, read: typeof fetch = fetch): Promise<string> {
  const saved = config.telnyx_connection_id?.trim()
  if (saved) return saved
  const key = config.telnyx_api_key?.trim()
  const digits = config.telnyx_phone_number?.replace(/\D/g, '') || ''
  const phone = digits.length === 10 ? '+1' + digits : '+' + digits
  if (!key || !/^\+[1-9]\d{7,14}$/.test(phone)) return ''
  const opts = { headers: { Authorization: 'Bearer ' + key }, redirect: 'error' as const, cache: 'no-store' as const }
  const url = new URL('https://api.telnyx.com/v2/phone_numbers')
  url.searchParams.set('filter[phone_number]', phone)
  try {
    const numbers = await read(url, { ...opts, signal: AbortSignal.timeout(6000) })
    if (!numbers.ok) return ''
    const rows = (await numbers.json()).data
    const matches = Array.isArray(rows) ? rows.filter(row => row.phone_number === phone) : []
    const id = matches.length === 1 ? matches[0].connection_id : ''
    if (typeof id !== 'string' || !/^\d+$/.test(id)) return ''
    // A SIP desk connection can receive calls but cannot originate a Call Control request.
    const app = await read('https://api.telnyx.com/v2/call_control_applications/' + id, { ...opts, signal: AbortSignal.timeout(6000) })
    if (!app.ok) return ''
    const data = (await app.json()).data
    return data?.id === id && data.active !== false ? id : ''
  } catch { return '' }
}
