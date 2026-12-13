export async function readYemotParams(req){ return new URL(req.url).searchParams; }
export const isHangup = p => p.get('hangup') === 'yes';
export const reply = t => new Response(t, {headers:{'content-type':'text/plain; charset=utf-8'}});
