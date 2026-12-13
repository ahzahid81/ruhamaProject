import { useSyncExternalStore } from "react";
import {
  getActiveSession,
  subscribeActiveSession,
} from "../services/session";

export default function useActiveSession() {
  return useSyncExternalStore(
    subscribeActiveSession,
    getActiveSession,
    getActiveSession
  );
}
