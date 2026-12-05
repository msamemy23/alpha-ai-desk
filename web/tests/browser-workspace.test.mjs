import assert from 'node:assert/strict'
import test from 'node:test'
import {shopWorkspace} from '../src/lib/browser/workspace.ts'

test('an authenticated shop only gets its own deployment-assigned Chrome workspace',()=>{
  const workspace=(shop,host='https://chrome.example.org',key='staff')=>shopWorkspace(shop,'shop-a',host,key)
  assert.equal(workspace('shop-a'),'https://chrome.example.org/#/cast/staff')
  assert.equal(workspace('shop-b'),null)
  assert.equal(workspace('shop-a','https://user:pass@chrome.example.org'),null)
  assert.equal(workspace('shop-a','http://chrome.example.org'),null)
  assert.equal(workspace('shop-a','https://chrome.example.org/?token=value'),null)
  assert.equal(workspace('shop-a','https://chrome.example.org','x?site=other'),null)
})
