/*
  Business Layer (rules only)
  - Checks login and "owner" rules
*/
const store = require('./persistence');

async function login(username, password) {
  const users = await store.getAllUsers();
  for (let i = 0; i < users.length; i++) {
    const u = users[i];
    if (u.username === username && u.password === password) {
      return { userId: u.id, username: u.username };
    }
  }
  return null;
}

function canAccessPhoto(session, photo) {
  return !!session && !!photo && photo.owner === session.userId;
}

async function getPhotoDetails(session, photoId) {
  const photo = await store.findPhoto(photoId);
  if (!photo) return { ok:false, reason:'Photo not found' };
  if (!canAccessPhoto(session, photo)) return { ok:false, reason:'Access denied: not your photo' };

  const albums = await store.getAllAlbums();
  const src = Array.isArray(photo.albums) ? photo.albums : [];
  const albumNames = [];
  for (let i = 0; i < src.length; i++) {
    const aid = src[i];
    let name = `Album ${aid}`;
    for (let j = 0; j < albums.length; j++) {
      if (albums[j].id === aid) { name = albums[j].name; break; }
    }
    albumNames.push(name);
  }

  return { ok:true, photo: { ...photo, albumNames } };
}

async function updatePhoto(session, photoId, patch) {
  const photo = await store.findPhoto(photoId);
  if (!photo) return { ok:false, reason:'Photo not found' };
  if (!canAccessPhoto(session, photo)) return { ok:false, reason:'Access denied: not your photo' };

  const updated = { ...photo };
  if (typeof patch.title === 'string' && patch.title.trim()) updated.title = patch.title.trim();
  if (typeof patch.description === 'string') updated.description = patch.description;
  if (typeof patch.resolution === 'string' && /^\d+x\d+$/.test((patch.resolution || '').trim())) updated.resolution = patch.resolution.trim();
  if (typeof patch.date === 'string' && patch.date.trim()) updated.date = patch.date.trim();

  const ok = await store.upsertPhoto(updated);
  if (!ok) return { ok:false, reason:'Failed to save changes' };
  return { ok:true, photo: updated };
}

async function addTag(session, photoId, tag) {
  const photo = await store.findPhoto(photoId);
  if (!photo) return { ok:false, reason:'Photo not found' };
  if (!canAccessPhoto(session, photo)) return { ok:false, reason:'Access denied: not your photo' };

  const updated = { ...photo, tags: Array.isArray(photo.tags) ? photo.tags.slice() : [] };
  const norm = String(tag ?? '').trim();
  if (!norm) return { ok:false, reason:'Tag cannot be blank' };

  let exists = false;
  for (let i = 0; i < updated.tags.length; i++) {
    if (updated.tags[i] === norm) { exists = true; break; }
  }
  if (!exists) updated.tags.push(norm);

  const ok = await store.upsertPhoto(updated);
  if (!ok) return { ok:false, reason:'Failed to save tag' };
  return { ok:true, photo: updated };
}

async function listMyPhotos(session) {
  const all = await store.getAllPhotos();
  const albums = await store.getAllAlbums();
  const mine = [];
  for (let i = 0; i < all.length; i++) {
    const p = all[i];
    if (p.owner === session.userId) {
      const src = Array.isArray(p.albums) ? p.albums : [];
      const albumNames = [];
      for (let k = 0; k < src.length; k++) {
        const aid = src[k];
        let name = `Album ${aid}`;
        for (let j = 0; j < albums.length; j++) {
          if (albums[j].id === aid) { name = albums[j].name; break; }
        }
        albumNames.push(name);
      }
      mine.push({ ...p, albumNames });
    }
  }
  return mine;
}

module.exports = {
  login, getPhotoDetails, updatePhoto, addTag, listMyPhotos
};
