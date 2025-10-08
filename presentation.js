/*
  Presentation Layer (CLI)
  - Prints and reads user input
  - Uses built-in readline (no npm)
*/
const readline = require('readline');
const biz = require('./business');

function ask(q) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(res => rl.question(q, ans => { rl.close(); res(ans); }));
}

let session = null;

function renderPhoto(p) {
  console.log("-------------------------------------------------");
  console.log(`ID: ${p.id}`);
  console.log(`Filename: ${p.filename}`);
  console.log(`Title: ${p.title}`);
  console.log(`Date: ${p.date}`);
  console.log(`Resolution: ${p.resolution}`);
  console.log(`Albums: ${(p.albumNames ?? []).join(", ")}`);
  console.log(`Tags: ${(p.tags ?? []).join(", ")}`);
  console.log(`Owner: ${p.owner}`);
  console.log("-------------------------------------------------");
}

async function menu() {
  console.log("\n=== Digital Media Catalog (A2) ===");
  console.log("1. Find Photo (by ID)");
  console.log("2. Update Photo Details");
  console.log("3. My Album Photo List");
  console.log("4. Tag Photo");
  console.log("5. Exit");
  return (await ask("Your selection> ")).trim();
}

async function handleFind() {
  const id = Number(await ask("Enter photo ID: "));
  if (Number.isNaN(id)) return console.log("Invalid ID.");
  const res = await biz.getPhotoDetails(session, id);
  if (!res.ok) return console.log(`Error: ${res.reason}`);
  renderPhoto(res.photo);
}

async function handleUpdate() {
  const id = Number(await ask("Enter photo ID to update: "));
  if (Number.isNaN(id)) return console.log("Invalid ID.");
  const title = await ask("New title (leave blank to keep): ");
  const description = await ask("New description (leave blank to keep): ");
  const resolution = await ask("New resolution (e.g., 1920x1080, leave blank to keep): ");
  const date = await ask("New ISO date (leave blank to keep): ");
  const res = await biz.updatePhoto(session, id, { title, description, resolution, date });
  if (!res.ok) return console.log(`Error: ${res.reason}`);
  console.log("Updated:");
  renderPhoto(res.photo);
}

async function handleListMine() {
  const list = await biz.listMyPhotos(session);
  if (list.length === 0) return console.log("You have no photos.");
  console.log(`You have ${list.length} photo(s):`);
  for (let i = 0; i < list.length; i++) renderPhoto(list[i]);
}

async function handleTag() {
  const id = Number(await ask("Enter photo ID to tag: "));
  if (Number.isNaN(id)) return console.log("Invalid ID.");
  const tag = await ask("Enter tag to add: ");
  const res = await biz.addTag(session, id, tag);
  if (!res.ok) return console.log(`Error: ${res.reason}`);
  console.log("Tagged:");
  renderPhoto(res.photo);
}

async function main() {
  console.log("== Login ==");
  const username = await ask("Username: ");
  const password = await ask("Password: ");
  session = await biz.login(username, password);
  if (!session) return console.log("Invalid credentials. Exiting.");

  console.log(`Welcome, ${session.username}!`);
  while (true) {
    const choice = await menu();
    if (choice === '1') await handleFind();
    else if (choice === '2') await handleUpdate();
    else if (choice === '3') await handleListMine();
    else if (choice === '4') await handleTag();
    else if (choice === '5') { console.log("Goodbye!"); return; }
    else console.log("Invalid selection.");
  }
}

main().catch(err => console.log("Unexpected error:", err?.message ?? err));
