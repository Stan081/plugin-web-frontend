/**
 * What a buyer can do with a ticket type right now.
 *
 * The API sends `ticketsRemaining` (after seats held by other buyers'
 * unfinished checkouts) and `saleState` on each ticket type. The page used to
 * work this out from `ticketsSold`, which the API never updated, so it let
 * buyers pick more tickets than were left. Checkout enforces the same numbers,
 * so this is only about showing the right thing.
 */
export type SaleState = "on_sale" | "sold_out" | "paused" | "not_started" | "ended";

/** Matches the API's per-order cap on free tickets. */
export const FREE_TICKET_LIMIT = 3;

/** Show "Only N left" once fewer than this share of a ticket type remains. */
export const LOW_STOCK_RATIO = 0.1;

type TicketLike = {
  ticketQuantity?: number;
  ticketsSold?: number;
  ticketsRemaining?: number;
  saleState?: SaleState;
  ticketSaleActive?: boolean;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  entryTicketType?: string;
  groupedTicketType?: string;
};

const validDate = (value?: string | Date | null) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export type TicketAvailability = {
  state: SaleState;
  canBuy: boolean;
  remaining: number;
  /** Most this buyer may pick in one order. */
  maxPerOrder: number;
  /** Fewer than 10% left (and some left). */
  lowStock: boolean;
  opensAt: Date | null;
  isFree: boolean;
};

export const ticketAvailability = (
  ticket: TicketLike | null | undefined,
  { eventEnded = false, now = new Date() }: { eventEnded?: boolean; now?: Date } = {}
): TicketAvailability => {
  const quantity = Math.max(0, Number(ticket?.ticketQuantity) || 0);
  const remaining =
    typeof ticket?.ticketsRemaining === "number"
      ? Math.max(0, ticket.ticketsRemaining)
      : // Older API without availability: best effort from the stored count.
        Math.max(0, quantity - (Number(ticket?.ticketsSold) || 0));
  const opensAt = validDate(ticket?.startDate);
  const closesAt = validDate(ticket?.endDate);
  const isFree = (ticket?.entryTicketType ?? ticket?.groupedTicketType) === "free";

  let state: SaleState;
  if (eventEnded || (closesAt && now > closesAt)) state = "ended";
  else if (ticket?.saleState) state = ticket.saleState;
  else if (ticket?.ticketSaleActive === false) state = "paused";
  else if (opensAt && now < opensAt) state = "not_started";
  else if (remaining <= 0) state = "sold_out";
  else state = "on_sale";
  // The page can be open a while: a sale window that has since opened, or the
  // last seats going, still need to show correctly between refreshes.
  if (state === "not_started" && opensAt && now >= opensAt) state = remaining > 0 ? "on_sale" : "sold_out";
  if (state === "on_sale" && remaining <= 0) state = "sold_out";

  const canBuy = state === "on_sale";
  const maxPerOrder = canBuy ? (isFree ? Math.min(FREE_TICKET_LIMIT, remaining) : remaining) : 0;
  const lowStock = canBuy && quantity > 0 && remaining > 0 && remaining < quantity * LOW_STOCK_RATIO;

  return { state, canBuy, remaining, maxPerOrder, lowStock, opensAt, isFree };
};
