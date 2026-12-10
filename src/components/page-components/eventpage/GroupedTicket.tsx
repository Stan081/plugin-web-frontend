"use client";
import React, { useState, useEffect } from "react";
import { HiOutlineMinus } from "react-icons/hi2";
import { HiPlus } from "react-icons/hi";
import { toFiat } from "@/lib/amount";
import ToolTipComponent from "@/components/ToolTipComponent";
import TicketPlacement from "./TicketPlacement";
import Cookies from "js-cookie";
import { useEventsContext } from "@/providers/events.provider";
import { useToast } from "@/components/ui/use-toast";
import { FREE_TICKET_LIMIT, ticketAvailability } from "@/lib/ticketAvailability";
import TicketAvailabilityNote from "./TicketAvailabilityNote";

const setCookie = (key: string, value: any, options = {}) => {
  try {
    Cookies.set(key, encodeURIComponent(JSON.stringify(value)), options);
  } catch (error) {
    console.error("Error setting cookie:", error);
  }
};

const GroupedTicket = ({ groupedTicket }: { groupedTicket: any; id: string }) => {
  const [counter, setCounter] = useState(0);

  const { tickets, setTickets } = useEventsContext();

  const { toast } = useToast();

  // console.log(groupedTicket);

  // Update counter when tickets or ticket name changes
  useEffect(() => {
    const ticket = tickets.find((t) => t.name === groupedTicket.ticketName);
    setCounter(ticket ? ticket.quantity : 0);
  }, [tickets, groupedTicket.ticketName]);

  const availability = ticketAvailability(groupedTicket);
  const { canBuy, maxPerOrder, isFree, remaining } = availability;

  // Update tickets array and persist to cookies
  const updateTickets = (
    ticketName: string,
    price: number,
    quantity: number,
    ticketId: string
  ) => {
    setTickets((prevTickets) => {
      const updatedTickets = [...prevTickets];
      const ticketIndex = updatedTickets.findIndex(
        (ticket) => ticket.name === ticketName
      );

      if (ticketIndex > -1) {
        if (quantity > 0) {
          updatedTickets[ticketIndex].quantity = quantity;
        } else {
          updatedTickets.splice(ticketIndex, 1);
        }
      } else if (quantity > 0) {
        updatedTickets.push({ name: ticketName, price, quantity, ticketId });
      }

      // Save updated tickets to cookies
      setCookie("tickets", updatedTickets, { expires: 7 });
      return updatedTickets;
    });
  };

  // The page refreshes availability; never keep a pick larger than what's left.
  useEffect(() => {
    if (counter > maxPerOrder) {
      updateTickets(groupedTicket.ticketName, groupedTicket.ticketPrice, maxPerOrder, groupedTicket?._id);
    }
  }, [counter, maxPerOrder]);

  // Increment ticket quantity
  const incrementTicket = () => {
    if (!canBuy) return;
    if (isFree && counter >= FREE_TICKET_LIMIT) {
      toast({
        variant: "destructive",
        title: "Free Tickets",
        description: `You can get at most ${FREE_TICKET_LIMIT} free tickets per order`,
      });
      return;
    }
    if (counter >= remaining) {
      toast({
        variant: "destructive",
        title: "No more tickets",
        description:
          remaining === 1
            ? `Only 1 "${groupedTicket.ticketName}" ticket is left`
            : `Only ${remaining} "${groupedTicket.ticketName}" tickets are left`,
      });
      return;
    }
    updateTickets(
      groupedTicket.ticketName,
      groupedTicket.ticketPrice,
      Math.min(counter + 1, maxPerOrder),
      groupedTicket?._id
    );
  };

  const atMax = !canBuy || counter >= maxPerOrder;

  // Decrement ticket quantity
  const decrementTicket = () => {
    const newQuantity = counter - 1;
    updateTickets(
      groupedTicket.ticketName,
      groupedTicket.ticketPrice,
      newQuantity,
      groupedTicket?._id
    );
  };

  return (
    <div className="border border-[#CFD9E8] rounded-lg flex justify-between items-start">
      <div className="flex gap-2">
        <div
          style={{
            backgroundColor: groupedTicket?.color
              ? groupedTicket?.color
              : "#646267",
          }}
          className="w-6 lg:w-8 h-24 rounded-tl-lg rounded-bl-lg"
        ></div>
        <div className="p-2 flex flex-col gap-4 justify-between">
          <p className="text-[#646267] font-pally-medium">
            {groupedTicket?.ticketName}
          </p>

          <div className="flex items-center gap-4">
            <p className="text-[#2C2B2E] font-pally-medium text-2xl">
              {groupedTicket?.groupedTicketType === "paid"
                ? toFiat(groupedTicket?.ticketPrice)
                : toFiat(0)}
            </p>
            <TicketAvailabilityNote availability={availability} />
          </div>
        </div>
      </div>
      <div className="p-2 space-y-4 flex flex-col justify-between items-end">
        <div className="flex items-center gap-3">
          <button
            onClick={decrementTicket}
            className="border border-[#555A6E] text-[#555A6E] p-1 rounded-full cursor-pointer"
            disabled={counter === 0}
          >
            <HiOutlineMinus size={20} />
          </button>
          <p className="font-pally-medium text-lg">{counter}</p>
          <button
            onClick={incrementTicket}
            type="button"
            aria-label={`Add a ${groupedTicket?.ticketName} ticket`}
            aria-disabled={atMax}
            // At the cap it stays clickable so the toast can say why.
            disabled={!canBuy}
            className={`${atMax ? "bg-gray-300 cursor-not-allowed" : "bg-destructive"} text-white rounded-full p-1`}
          >
            <HiPlus size={20} />
          </button>
        </div>
        <ToolTipComponent
          button={
            <p className="font-pally-regular text-sm destructive">Learn more</p>
          }
          content={
            <TicketPlacement
              color={groupedTicket?.color}
              seatmap={groupedTicket?.seatMap}
              text={groupedTicket?.ticketPeaks}
            />
          }
        />
      </div>
    </div>
  );
};

export default GroupedTicket;
