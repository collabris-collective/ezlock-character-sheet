const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const maximumBytes = 6_000_000;

function json(value, status = 200) {
  return Response.json(value, {status, headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}});
}

async function characters(request, db, pathname) {
  const owner = request.headers.get('oai-authenticated-user-id');
  if (!owner) return json({error: 'Sign in to access saved characters.'}, 401);
  if (pathname === '/api/characters' && request.method === 'GET') {
    const {results} = await db.prepare(
      'SELECT id, name, revision FROM saved_characters WHERE owner_id = ? ORDER BY updated_at DESC, id'
    ).bind(owner).all();
    return json(results);
  }

  const id = pathname.slice('/api/characters/'.length);
  if (!pathname.startsWith('/api/characters/') || !idPattern.test(id)) return json({error: 'Character not found.'}, 404);
  if (request.method === 'GET') {
    const {results} = await db.prepare(
      'SELECT revision, content FROM saved_characters JOIN character_chunks ON saved_characters.owner_id = character_chunks.owner_id AND id = character_id WHERE saved_characters.owner_id = ? AND id = ? ORDER BY position'
    ).bind(owner, id).all();
    if (!results.length) return json({error: 'Character not found.'}, 404);
    return json({id, revision: results[0].revision, sheet: JSON.parse(results.map(row => row.content).join(''))});
  }
  if (request.method !== 'PUT') return json({error: 'Method not allowed.'}, 405);
  const origin = request.headers.get('Origin');
  if ((origin && origin !== new URL(request.url).origin) ||
      !request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
    return json({error: 'Invalid request.'}, 403);
  }
  if (Number(request.headers.get('Content-Length')) > maximumBytes) return json({error: 'This sheet is too large to save to your account.'}, 413);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > maximumBytes) return json({error: 'This sheet is too large to save to your account.'}, 413);
  let data;
  try { data = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { return json({error: 'Invalid sheet data.'}, 400); }
  const {sheet, revision} = data ?? {};
  if (!sheet || !sheet.fields || typeof sheet.fields !== 'object' || Array.isArray(sheet.fields) ||
      !Array.isArray(sheet.references) || (revision !== null && !idPattern.test(revision ?? ''))) {
    return json({error: 'Invalid sheet data.'}, 400);
  }
  const name = typeof sheet.fields.name === 'string' ? sheet.fields.name.trim().slice(0, 150) : '';
  const newRevision = crypto.randomUUID();
  const time = Date.now();
  const head = revision === null
    ? db.prepare('INSERT INTO saved_characters (owner_id, id, name, revision, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
      .bind(owner, id, name || 'Unnamed character', newRevision, time)
    : db.prepare('UPDATE saved_characters SET name = ?, revision = ?, updated_at = ? WHERE owner_id = ? AND id = ? AND revision = ?')
      .bind(name || 'Unnamed character', newRevision, time, owner, id, revision);
  const revisionExists = 'EXISTS (SELECT 1 FROM saved_characters WHERE owner_id = ? AND id = ? AND revision = ?)';
  const batch = [head, db.prepare('DELETE FROM character_chunks WHERE owner_id = ? AND character_id = ? AND ' + revisionExists)
    .bind(owner, id, owner, id, newRevision)];
  const snapshot = JSON.stringify(sheet);
  const chunks = snapshot.match(/[\s\S]{1,200000}/gu) ?? [];
  for (const [position, content] of chunks.entries()) {
    batch.push(db.prepare('INSERT INTO character_chunks (owner_id, character_id, position, content) SELECT ?, ?, ?, ? WHERE ' + revisionExists)
      .bind(owner, id, position, content, owner, id, newRevision));
  }
  const [result] = await db.batch(batch);
  if (!result.meta.changes) return json({error: 'This character changed on another device. Open the saved version or save this sheet as a copy.'}, 409);
  return json({id, name: name || 'Unnamed character', revision: newRevision});
}

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    if (pathname === '/api/characters' || pathname.startsWith('/api/characters/')) {
      try { return await characters(request, env.DB, pathname); }
      catch (error) {
        console.error('Character storage failed', error?.name);
        return json({error: 'Account storage is temporarily unavailable.'}, 503);
      }
    }
    const asset = assets[pathname === '/' ? '/home.html' : pathname];
    if (!Array.isArray(asset) || !['GET', 'HEAD'].includes(request.method)) return new Response('Not found', {status: 404});
    const [type, body, binary] = asset;
    return new Response(request.method === 'HEAD' ? null : binary ? Uint8Array.from(atob(body), byte => byte.charCodeAt(0)) : body, {
      headers: {'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff'}
    });
  }
};
