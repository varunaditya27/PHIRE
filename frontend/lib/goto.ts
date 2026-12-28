// How the finder tells a page what to open. The name of a test never goes in the address bar or the browser's history.

type Kind = "result" | "record";

let waiting: { kind: Kind; key: string } | null = null;
let listener: { kind: Kind; open: (key: string) => void } | null = null;

export function goTo(kind: Kind, key: string) {
  if (listener?.kind === kind) listener.open(key);
  else waiting = { kind, key };
}

/** A page says it can open these. Anything asked for while it was on its way is opened now. */
export function onGoTo(kind: Kind, open: (key: string) => void) {
  const mine = { kind, open };
  listener = mine;
  if (waiting?.kind === kind) open(waiting.key);
  waiting = null;
  return () => {
    if (listener === mine) listener = null;
  };
}
