/**
 * The moment to ask about notifications: the customer has just moved money, so being told how it ends is useful to
 * them. Noted when the server accepts a withdrawal, a transfer or a trade; `PushHost` asks once they are back on a tab.
 * Kept in memory only: if the app closes first, the next money move is as good a moment.
 */
let moneyMoved = false;

export function noteMoneyMoved(): void {
  moneyMoved = true;
}

/** True once per money move. */
export function takeMoneyMoved(): boolean {
  const moved = moneyMoved;
  moneyMoved = false;
  return moved;
}
