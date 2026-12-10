import React, { FC } from "react";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";
import { TicketAvailability } from "@/lib/ticketAvailability";

const formatOpens = (date: Date) =>
  date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

/**
 * One line under a ticket's price saying why it can't be bought, or that it's
 * nearly gone. Nothing is shown for an ordinary on-sale ticket.
 */
const TicketAvailabilityNote: FC<{ availability: TicketAvailability }> = ({ availability }) => {
  const { state, remaining, lowStock, opensAt } = availability;

  if (state === "sold_out") {
    return <span className="bg-red-500 text-white py-0.5 px-2 rounded-3xl text-xs font-pally-medium">Sold out</span>;
  }
  if (state === "ended") {
    return (
      <span className="bg-red-500 text-white py-0.5 px-2 rounded-3xl text-xs font-pally-medium">
        Ticket sales ended
      </span>
    );
  }
  if (state === "paused") {
    return (
      <span className="bg-gray-200 text-gray-700 py-0.5 px-2 rounded-3xl text-xs font-pally-medium">
        Sales paused
      </span>
    );
  }
  if (state === "not_started") {
    return (
      <span className="text-xs text-yellow-700 font-pally-regular">
        {opensAt ? `On sale ${formatOpens(opensAt)}` : "Not on sale yet"}
      </span>
    );
  }
  if (lowStock) {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 bg-amber-50 border border-amber-300 text-amber-800 py-0.5 px-2 rounded-3xl text-xs font-pally-medium"
      >
        <HiOutlineExclamationTriangle size={14} aria-hidden />
        Only {remaining} left
      </span>
    );
  }
  return null;
};

export default TicketAvailabilityNote;
