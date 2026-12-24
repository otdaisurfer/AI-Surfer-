import { useEffect, useState } from "react";
import { auth } from "../lib/firebase";

// Never substitute a Supabase identifier for an unrelated Firebase session.
export function useFirestoreIdentity(accountId?: string) {
  const [identity, setIdentity] = useState(auth.currentUser);
  useEffect(() => auth.onAuthStateChanged(setIdentity), []);
  return identity && identity.uid === accountId ? identity : null;
}
