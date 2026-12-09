import "server-only";
import { after } from "next/server";

/** Runs a task once the response has gone, so nobody waits on the mail server. */
export function defer(task: () => Promise<void>): void {
  after(task);
}
