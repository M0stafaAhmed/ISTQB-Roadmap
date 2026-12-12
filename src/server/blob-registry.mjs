import {get,put,BlobPreconditionFailedError} from '@vercel/blob';
const LIMIT=2_000_000;
export function blobRegistry(pathname){
 return {
  async read(){
   const result=await get(pathname,{access:'private',useCache:false});
   if(!result)return {rows:[],etag:null};
   if(result.statusCode!==200||!result.stream||!result.blob.etag||result.blob.size>LIMIT)throw Error('Registry unavailable.');
   const reader=result.stream.getReader(),chunks=[];let n=0;
   try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>LIMIT){await reader.cancel();throw Error('Registry exceeds size limit.')}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
   const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(data?.version!==1||!Array.isArray(data.records)||data.records.some(r=>typeof r?.lookupId!=='string'||!Number.isSafeInteger(r.lookups)||r.lookups<0))throw Error('Invalid registry; no write performed.');
   return {rows:data.records,etag:result.blob.etag}
  },
  async write(rows,etag){
   const body=JSON.stringify({version:1,records:rows});if(Buffer.byteLength(body)>LIMIT)throw Error('Registry exceeds size limit.');
   try{await put(pathname,body,{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:etag!==null,...(etag!==null?{ifMatch:etag}:{}),cacheControlMaxAge:60});return true}
   catch(e){if(e instanceof BlobPreconditionFailedError)return false;
    // First-writer race: retry only if an object now exists, never blindly overwrite.
    if(etag===null){const latest=await get(pathname,{access:'private',useCache:false});if(latest){await latest.stream?.cancel();return false}}
    throw e
   }
  }
 }
}
