import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

// Every piece of app data (users, videos, past papers, payment requests,
// unlocks, settings) is stored as one document in the "phunzira" collection,
// keyed by name. This mirrors how the original Claude-artifact prototype
// stored things, just backed by a real shared database instead.

export async function loadJSON(key, fallback) {
  try {
    const snap = await getDoc(doc(db, "phunzira", key));
    return snap.exists() ? snap.data().value : fallback;
  } catch (e) {
    console.error("load failed:", key, e);
    return fallback;
  }
}

export async function saveJSON(key, value) {
  try {
    await setDoc(doc(db, "phunzira", key), { value });
  } catch (e) {
    console.error("save failed:", key, e);
  }
}
