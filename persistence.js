/*
  Persistence Layer (storage only)
  - Reads/writes JSON files
  - No user prompts here
*/
const fs = require('fs').promises;
const DATA_DIR = __dirname + "/data";

async function readJson(file) {
  const path = `${DATA_DIR}/${file}`;
  try {
    const raw = await fs.readFile(path, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return null;
  }
}

async function writeJson(file, obj) {
  const path = `${DATA_DIR}/${file}`;
  try {
    await fs.writeFile(path, JSON.stringify(obj, null, 2), 'utf8');
    return true;
  } catch (err) {
    return false;
  }
}

async function getAllUsers() { return await readJson('users.json') ?? []; }
async function getAllAlbums() { return await readJson('albums.json') ?? []; }
async function getAllPhotos() { return await readJson('photos.json') ?? []; }

async function findPhoto(photoId) {
  const list = await getAllPhotos();
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === photoId) return list[i];
  }
  return null;
}

async function upsertPhoto(photo) {
  const list = await getAllPhotos();
  let idx = -1;
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === photo.id) { idx = i; break; }
  }
  if (idx >= 0) list[idx] = photo; else list.push(photo);
  return await writeJson('photos.json', list);
}

module.exports = {
  getAllUsers, getAllAlbums, getAllPhotos, findPhoto, upsertPhoto
};
