import assert from 'node:assert/strict'
import test from 'node:test'
import { allowsBulk, channelOf, smsOptionsFor, textReady } from '../src/lib/text-channel.ts'
import { phoneUpdates } from '../src/lib/phone-settings.ts'

test('manual handoff overrides configured calling and Android credentials for all send options', () => {
  const settings = { sms_channel: 'manual', telnyx_api_key: 'fixture', telnyx_phone_number: 'fixture', phone_gateway: 'httpsms', phone_gateway_key: 'fixture', phone_gateway_number: 'fixture' }
  assert.equal(channelOf(settings).why, 'manual')
  assert.equal(textReady(settings), false)
  assert.equal(allowsBulk(settings), false)
  assert.throws(() => smsOptionsFor(settings), /Google Messages/)
  assert.equal(phoneUpdates({ sms_channel: 'manual' }, {}).ok, true)
})
