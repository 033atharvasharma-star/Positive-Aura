// Node 20+ only. Keep this module and all credentials on your server.
import {createPrivateKey,generateKeyPairSync,sign} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const endpoint = 'https://api.aura6media.com/api/v1/intake'
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')

export function generateCredentials(){
  const {publicKey,privateKey} = generateKeyPairSync('ed25519')
  return {publicKey:publicKey.export({format:'jwk'}).x,
    secret:privateKey.export({format:'der',type:'pkcs8'}).toString('base64')}
}

export function signEvent(event,eventId,{id=process.env.AURAOS_CONNECTION_ID,
  secret=process.env.AURAOS_PRIVATE_KEY,now=Math.floor(Date.now()/1000)}={}){
  if(!secret || !id || !eventId) throw new Error('Missing connection credentials or event ID')
  const key = createPrivateKey({key:Buffer.from(secret,'base64'),format:'der',type:'pkcs8'})
  if(key.asymmetricKeyType!=='ed25519') throw new Error('Expected an Ed25519 key')
  const header = encode({alg:'EdDSA',typ:'auraos-intake+jwt',kid:id})
  const payload = encode({iss:id,aud:endpoint,iat:now,exp:now+90,jti:eventId,event})
  const input = header+'.'+payload
  return input+'.'+sign(null,Buffer.from(input),key).toString('base64url')
}

export async function sendEvent(event,eventId){
  const response = await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/jwt'},body:signEvent(event,eventId)})
  const result = await response.json().catch(()=>null)
  if(!response.ok || !result?.accepted || result.eventId!==eventId){
    throw Object.assign(new Error(result?.error || 'Unconfirmed delivery'),{status:response.status})
  }
  return result
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href && process.argv[2]==='init'){
  const {publicKey,secret} = generateCredentials()
  const file = join(homedir(),'.auraos-'+publicKey.slice(0,10)+'.env')
  writeFileSync(file,'AURAOS_PRIVATE_KEY='+secret+'\n',{flag:'wx',mode:0o600})
  console.log('Keep this file private and move its value to server secrets:',file)
  console.log('Public key to register in AuraOS:',publicKey)
}
