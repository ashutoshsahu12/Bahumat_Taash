import { getFirebaseApp } from "./firebase";

const PLAYER_ID_MIN = 1_000_000_000n;
const PLAYER_ID_RANGE = 9_000_000_000n;
const RANDOM_53_BIT_RANGE = 1n << 53n;
const RANDOM_LIMIT = RANDOM_53_BIT_RANGE - (RANDOM_53_BIT_RANGE % PLAYER_ID_RANGE);

async function getFirestoreApi() {
  const firestore = await import("@firebase/firestore");
  return { ...firestore, db: firestore.getFirestore(getFirebaseApp()) };
}

export function normalizeGameName(value) {
  const name = String(value || "").trim();
  if (!name) throw new Error("Enter an in-game name.");
  if (name.length > 12) throw new Error("In-game names must be 12 characters or fewer.");
  if (/[\/\u0000-\u001f\u007f]/.test(name) || name === "." || name === ".." || /^__.*__$/.test(name)) {
    throw new Error("That in-game name contains unsupported characters.");
  }
  return name;
}

function getGameNameKey(name) {
  return name.toLowerCase();
}

function generatePlayerId() {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error("Secure ID generation is unavailable in this browser.");
  }

  while (true) {
    const random = new Uint32Array(2);
    globalThis.crypto.getRandomValues(random);
    const value = (BigInt(random[0] & 0x001fffff) << 32n) | BigInt(random[1]);
    if (value < RANDOM_LIMIT) {
      return String(PLAYER_ID_MIN + (value % PLAYER_ID_RANGE));
    }
  }
}

function readProfile(uid, data) {
  if (
    !data ||
    data.uid !== uid ||
    typeof data.name !== "string" ||
    !/^\d{10}$/.test(data.playerId)
  ) {
    throw new Error("Your saved player profile is invalid. Please contact support.");
  }
  return { name: data.name, playerId: data.playerId };
}

export async function getPlayerProfile(uid) {
  const { db, doc, getDoc } = await getFirestoreApi();
  const profileSnapshot = await getDoc(doc(db, "users", uid));
  if (!profileSnapshot.exists()) return null;
  return readProfile(uid, profileSnapshot.data());
}

export async function registerPlayerProfile(uid, rawName) {
  const name = normalizeGameName(rawName);
  const nameKey = getGameNameKey(name);
  const { db, doc, runTransaction } = await getFirestoreApi();
  const userRef = doc(db, "users", uid);
  const nameRef = doc(db, "usernames", nameKey);

  return runTransaction(db, async (transaction) => {
    const existingProfile = await transaction.get(userRef);
    if (existingProfile.exists()) {
      return readProfile(uid, existingProfile.data());
    }

    const existingName = await transaction.get(nameRef);
    if (existingName.exists()) {
      throw new Error("That in-game name is already taken. Try another.");
    }

    let playerId;
    let playerIdRef;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      playerId = generatePlayerId();
      playerIdRef = doc(db, "playerIds", playerId);
      const existingId = await transaction.get(playerIdRef);
      if (!existingId.exists()) break;
      playerId = null;
    }

    if (!playerId || !playerIdRef) {
      throw new Error("Could not reserve a player ID. Please try again.");
    }

    const profile = { uid, name, nameKey, playerId };
    transaction.set(userRef, profile);
    transaction.set(nameRef, { uid });
    transaction.set(playerIdRef, { uid });
    return { name, playerId };
  });
}
