import test from 'node:test'
import assert from 'node:assert/strict'
import { callingConnection } from '../src/lib/calling-connection.ts'
import { deskNotification } from '../src/lib/desk-phone.ts'

const config = {telnyx_api_key:'fixture',telnyx_phone_number:'(713) 555-0100'}
test('a saved calling application needs no directory lookup',async()=>{
  assert.equal(await callingConnection({...config,telnyx_connection_id:'123'},()=>{throw Error('unexpected request')}),'123')
})
test('only the exact number and active Call Control application are accepted',async()=>{
  const urls=[]
  const read=async u=>{
    const url=new URL(u);urls.push(url.pathname)
    if(url.pathname==='/v2/phone_numbers') {
      assert.equal(url.searchParams.get('filter[phone_number]'),'+17135550100')
      return Response.json({data:[{phone_number:'+17135550101',connection_id:'77'},{phone_number:'+17135550100',connection_id:'88'}]})
    }
    return Response.json({data:{id:'88',active:true}})
  }
  assert.equal(await callingConnection(config,read),'88')
  assert.deepEqual(urls,['/v2/phone_numbers','/v2/call_control_applications/88'])
  assert.equal(await callingConnection(config,async u=>new URL(u).pathname.endsWith('88')?new Response(null,{status:404}):read(u)),'')
  assert.equal(await callingConnection(config,async()=>Response.json({data:[]})),'')
})
test('incoming calls ring, answer and end without acting on a second line',()=>{
  const call={id:'test',direction:'inbound',state:'ringing'}
  assert.equal(deskNotification(undefined,call),'ringing')
  assert.equal(deskNotification('test',{...call,state:'active'}),'active')
  assert.equal(deskNotification('test',{...call,id:'other',state:'hangup'}),null)
  assert.equal(deskNotification('test',{...call,state:'hangup'}),'ended')
  assert.equal(deskNotification(undefined,{...call,state:'destroy'}),null)
  assert.equal(deskNotification(undefined,{...call,direction:'outbound'}),null)
})
