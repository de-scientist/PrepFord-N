export function cn(...inputs: unknown[]) {
  return inputs
    .flat(Infinity as 1)
    .filter((x): x is string => typeof x === "string" && Boolean(x.trim()))
    .join(" ");
}
