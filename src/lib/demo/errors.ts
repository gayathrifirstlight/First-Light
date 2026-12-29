/** Shown when a change to the sample shop couldn't be made. */
export const FULL = "That's as much as the sample shop can hold. Choose Start again to clear your changes.";

export function sampleError(error: unknown): string | null {
  if (!error) return null;
  return error === "full" ? FULL : "That couldn't be saved. Please check it and try again.";
}
