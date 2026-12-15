// מחליף את המודול של פתרונאי: קריאת הפרמטרים שימות שולחת (GET או POST) ותשובה בטקסט פשוט.
export async function readYemotParams(req) {
  const params = new URL(req.url).searchParams;
  if (req.method === 'POST') {
    const body = await req.text();
    for (const [k, v] of new URLSearchParams(body)) if (!params.has(k)) params.append(k, v);
  }
  return params;
}
export const isHangup = p => p.get('hangup') === 'yes';
export const reply = t => new Response(t, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
