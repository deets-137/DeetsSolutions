#!/usr/bin/env node
// Node 22+. See docs/data.md for credentials and usage.
// https://developer.apple.com/documentation/applemusicapi/create-a-new-library-playlist
import { readFile } from 'node:fs/promises';
import { parseArgs, parseEnv } from 'node:util';

const name = "Deets' 2026 SOTDs";
const journal = 'https://deets.solutions/sotd/songs.json';
const playlists = '/v1/me/library/playlists';
const apple = 'https://api.music.apple.com';

function selectTracks({ songs }) {
  const posts = songs.filter(s => s.author === 'Deets' && s.date.startsWith('2026-'))
    .sort((a, b) => Date.parse(a.posted_at) - Date.parse(b.posted_at));
  if (!posts.length) throw new Error('No Deets posts found for 2026.');
  const ids = new Set();
  for (const song of posts) {
    const url = URL.parse(song.apple_music_url || song.url);
    const id = url?.searchParams.get('i') || url?.pathname.match(/\/song\/(?:[^/]+\/)?(\d+)\/?$/)?.[1];
    if (url?.hostname !== 'music.apple.com' || !/^\d+$/.test(id)) {
      throw new Error(`Missing Apple Music song ID for post ${song.post_id} on ${song.date}. Check the journal before creating.`);
    }
    ids.add(id);
  }
  console.log(`${name} — ${posts.length} posts through ${posts.at(-1).date}, ${ids.size} unique songs in first-post order.`);
  return Array.from(ids, id => ({ id, type: 'songs' }));
}

async function credentials(file) {
  let env = {};
  try {
    env = parseEnv(await readFile(file || new URL('../.env', import.meta.url), 'utf8'));
  } catch (error) {
    if (file || error.code !== 'ENOENT') throw error;
  }
  function token(key) {
    const value = (process.env[key] ?? env[key])?.trim();
    if (!value || /\s/.test(value)) throw new Error(`Set ${key} to the raw token in your environment or .env.`);
    return value;
  }
  return {
    Authorization: 'Bearer ' + token('APPLE_MUSIC_DEVELOPER_TOKEN'),
    'Music-User-Token': token('APPLE_MUSIC_USER_TOKEN')
  };
}

async function create(tracks, headers) {
  async function request(path, body) {
    const url = new URL(path, apple);
    if (url.origin !== apple || url.pathname !== playlists) throw new Error('Unexpected Apple pagination URL.');
    const response = await fetch(url, {
      method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(30000),
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body)
    });
    if (response.status !== (body ? 201 : 200)) {
      const hint = {
        401: 'Check developer token expiry and origin restrictions.',
        403: 'Check Music User Token authorization and Apple Music subscription.',
        429: 'Rate limited. Wait before trying again.'
      }[response.status];
      const result = await response.json().catch(() => null);
      const code = result?.errors?.[0]?.code;
      throw new Error(`Apple Music HTTP ${response.status} ${code || ''} ${hint || ''}`.trim());
    }
    return response.json();
  }

  // Check every page before writing. Apple may take time to show a new playlist.
  let next = playlists;
  while (next) {
    const page = await request(next);
    if (page.data.some(p => p.attributes?.name === name)) {
      console.log('A playlist with this name already exists. No changes made.');
      return;
    }
    next = page.next;
  }

  // Send all catalog IDs with creation. Never retry an ambiguous write automatically.
  try {
    const result = await request(playlists, {
      attributes: { name, isPublic: false },
      relationships: { tracks: { data: tracks } }
    });
    console.log(`Created private playlist ${result.data[0].id} with ${tracks.length} songs requested. Allow time for library sync.`);
  } catch (error) {
    console.error('Check your library before retrying. Apple may have received the request.');
    throw error;
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    create: { type: 'boolean' }, local: { type: 'boolean' },
    env: { type: 'string' }, help: { type: 'boolean' }
  } });
  if (values.help) {
    console.log('node scripts/sotd-playlist.mjs [--local] [--create] [--env PATH]\nDefaults to a live journal preview. --local reads sotd/songs.json.\n--create needs APPLE_MUSIC_DEVELOPER_TOKEN and APPLE_MUSIC_USER_TOKEN.');
    return;
  }
  let source;
  if (values.local) {
    source = JSON.parse(await readFile(new URL('../sotd/songs.json', import.meta.url), 'utf8'));
  } else {
    const response = await fetch(journal, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Journal HTTP ${response.status}. Try --local with a current checkout.`);
    source = await response.json();
  }
  const tracks = selectTracks(source);
  if (values.create) await create(tracks, await credentials(values.env));
  else console.log('Preview only. Run with --create to save the private playlist.');
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
