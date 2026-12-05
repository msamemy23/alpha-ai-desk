/** A deployment-owned, authenticated Chrome workspace. Never interpret a website typed in the address bar as a workspace. */
export function workspaceOrigin(raw: string | undefined): string | null {
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null
    return url.origin
  } catch { return null }
}

export function shopWorkspace(shopId: string, configuredShop: string | undefined, origin: string | undefined, cast: string | undefined): string | null {
  const host = workspaceOrigin(origin)
  if (!host || !shopId || shopId !== configuredShop || !cast || !/^[a-zA-Z0-9_-]{1,120}$/.test(cast)) return null
  return host + '/#/cast/' + cast
}
/** Website input is only a launch parameter inside the configured workspace fragment. */
export function workspaceFrame(base: string | null, website?: string): string | null {
  if (!base) return null
  try {
    const host = new URL(base)
    if (host.protocol !== 'https:' || host.username || host.password || host.pathname !== '/' || host.search || !/^#\/cast\/[a-zA-Z0-9_-]+$/.test(host.hash)) return null
    if (website) {
      const target = new URL(website)
      if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) return null
      host.hash += '?kasm_url=' + encodeURIComponent(target.href)
    }
    return host.href
  } catch { return null }
}
