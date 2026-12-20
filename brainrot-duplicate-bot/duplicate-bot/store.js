const fs = require("node:fs");
const path = require("node:path");

const DATA_FILE = path.join(__dirname, "data.json");
const MAX_RECORDS = 5000;

let records = [];

function load() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    records = Array.isArray(parsed) ? parsed : [];
  } catch {
    records = [];
  }
}

function save() {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(records, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

function add(record) {
  records.push(record);
  if (records.length > MAX_RECORDS) {
    records = records.slice(records.length - MAX_RECORDS);
  }
  save();
}

// Newest first
function latest(limit) {
  return records.slice(-limit).reverse();
}

function hasEvent(eventId) {
  return records.some((r) => r.eventId === eventId);
}

function findByUUID(uuid) {
  return records.filter((r) => r.uuid === uuid).reverse();
}

function findByUser(userId) {
  return records.filter((r) => String(r.userId) === String(userId)).reverse();
}

load();

module.exports = { add, hasEvent, latest, findByUUID, findByUser };
