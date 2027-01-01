export async function onRequest({request}) {
  const fail=status=>Response.json({error:'Flight lookup unavailable'},{status,headers:{'Cache-Control':'no-store'}})
  if(request.method!=='GET')return fail(405)
  const params=new URL(request.url).searchParams
  const origin=params.get('origin'), destination=params.get('destination'), month=params.get('month')
  if(!/^[A-Z]{3}$/.test(origin)||!/^[A-Z]{3}$/.test(destination)||origin===destination||!/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(month))return fail(400)
  const query=new URLSearchParams({origin,destination,month})
  try{
    const response=await fetch('https://kutrip-api.zhvgzhvg73.workers.dev/flights?'+query,{redirect:'error',signal:AbortSignal.timeout(14000)})
    if(!response.ok){
      const body=await response.json().catch(()=>null)
      const upstream=body?.error==='Aviasales'?body.status:response.status
      if(upstream===400&&response.status===502)return fail(422)
      return fail([400,429,503,504].includes(upstream)?upstream:502)
    }
    const result=await response.json()
    if(result.origin!==origin||result.destination!==destination||!Array.isArray(result.flights))return fail(502)
    return Response.json(result,{headers:{'Cache-Control':'public, max-age=120','X-Content-Type-Options':'nosniff'}})
  }catch(e){return fail(e.name==='TimeoutError'?504:502)}
}
