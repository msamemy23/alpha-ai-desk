import './helpers/route-test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { makeSettingsDb } from './helpers/fake-settings-db.mjs'
import { NextRequest } from './helpers/route-stubs/next-server.mjs'
const { GET } = await import('../src/app/api/webrtc-token/route.ts')

function desk(credential) {
  const row = { shop_id: 'shop-a', shop_name: 'Test shop', telnyx_api_key: 'test-only', telnyx_phone_number: '+17135550100',
    telnyx_connection_id: 'ai-app', webrtc_connection_id: 'desk', webrtc_credential_id: credential, telnyx_outbound_voice_profile_id: '' }
  globalThis.__routeAuth = { shopId: row.shop_id, userId: 'staff', role: 'staff' }
  globalThis.__routeDb = makeSettingsDb({ columns: Object.keys(row), rows: [row] })
  return globalThis.__routeDb.state
}

for (const query of ['', '?mode=receive']) {
  test('an existing desk credential only requests a session token for ' + (query ? 'answering' : 'dialing'), async t => {
    const db = desk('saved')
    const request = t.mock.method(globalThis, 'fetch', async () => new Response('synthetic-token'))
    const response = await GET(new NextRequest('https://shop.example/api/webrtc-token' + query))
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal((await response.json()).token, 'synthetic-token')
    assert.equal(request.mock.callCount(), 1)
    assert.equal(request.mock.calls[0].arguments[0], 'https://api.telnyx.com/v2/telephony_credentials/saved/token')
    assert.deepEqual(db.writes, [])
  })
}

test('listening on an unconfigured desk makes no provider calls or settings changes', async t => {
  const db = desk('')
  const request = t.mock.method(globalThis, 'fetch', async () => new Response('unexpected'))
  const response = await GET(new NextRequest('https://shop.example/api/webrtc-token?mode=receive'))
  assert.equal(response.status, 409)
  assert.equal(request.mock.callCount(), 0)
  assert.deepEqual(db.writes, [])
})
