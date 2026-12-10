import ToolTipComponent from "@/components/ToolTipComponent";
import { toFiat } from "@/lib/amount";
import React, { FC, Fragment, useEffect } from "react";
import TicketPlacement from "./TicketPlacement";
import { HiOutlineMinus, HiPlus } from "react-icons/hi2";
import { useEventsContext } from "@/providers/events.provider";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { useToast } from "@/components/ui/use-toast";
import { FREE_TICKET_LIMIT, ticketAvailability } from "@/lib/ticketAvailability";
import TicketAvailabilityNote from "./TicketAvailabilityNote";

type Props = {
  ticketQuantity: number;
  ticketName: string;
  ticketPrice?: number;
  entryTicketType: string;
  ticketPeaks: string;
  ticketsSold: number;
  ticketsRemaining?: number;
  saleState?: "on_sale" | "sold_out" | "paused" | "not_started" | "ended";
  _id: string;
  startDate: string;
  endDate?: string;
  ticketSaleActive: boolean;
};

interface EntryProps {
  entryTicket: Props;
  id: string;
  isPassed: boolean;
}

const setCookie = (key: string, value: Record<string, unknown>) => {
  try {
    Cookies.set(key, JSON.stringify(value)); // Serialize the object
  } catch (error) {
    console.error("Error setting value:", error);
  }
};

const EntryTicketComponent: FC<EntryProps> = ({
  entryTicket,
  id,
  isPassed,
}) => {
  const { counter, setCounter } = useEventsContext();

  const router = useRouter();

  const { toast } = useToast();

  const availability = ticketAvailability(entryTicket, { eventEnded: isPassed });
  const { canBuy, maxPerOrder, isFree, remaining } = availability;

  // The page refreshes availability; never keep a pick larger than what's left.
  useEffect(() => {
    if (counter > maxPerOrder) setCounter(maxPerOrder);
  }, [counter, maxPerOrder, setCounter]);

  const handleIncrement = () => {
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
        description: remaining === 1 ? "Only 1 ticket is left" : `Only ${remaining} tickets are left`,
      });
      return;
    }
    setCounter((prev: number) => Math.min(prev + 1, maxPerOrder));
  };

  const handleDecrement = () => {
    setCounter((prev: number) => Math.max(0, prev - 1));
  };

  const atMax = !canBuy || counter >= maxPerOrder;

  const handleEntryTicket = () => {
    if (counter > 0 && canBuy && counter <= maxPerOrder) {
      const data = {
        name: entryTicket?.ticketName,
        price:
          entryTicket?.ticketPrice === undefined ? 0 : entryTicket?.ticketPrice,
        quantity: counter,
        ticketId: entryTicket?._id,
      };
      setCookie("entryTicket", data);
      router.push(`/explore-events/${id}/checkout`);
    }
  };

  return (
    <Fragment>
      <div className="border border-[#CFD9E8] rounded-lg flex justify-between items-start">
        <div className="p-2 flex flex-col gap-4 justify-between">
          <p className="text-[#646267] font-pally-medium">
            {entryTicket?.ticketName
              ? entryTicket?.ticketName.slice(0, 1).toLocaleUpperCase() +
                entryTicket?.ticketName.slice(1)
              : entryTicket?.ticketName}
          </p>
          <div className="flex items-center gap-4">
            <p className="text-[#2C2B2E] font-pally-bold text-2xl">
              {entryTicket?.entryTicketType === "paid"
                ? toFiat(entryTicket?.ticketPrice)
                : toFiat(0)}
            </p>
            <TicketAvailabilityNote availability={availability} />
          </div>
        </div>

        <div className="p-2 space-y-4 flex flex-col justify-between items-end">
          <div className="flex items-center gap-3">
            <button
              onClick={handleDecrement}
              className={`border border-[#555A6E] ${
                counter === 0
                  ? "bg-gray-200 border-gray-200 cursor-not-allowed"
                  : "cursor-pointer"
              } text-[#555A6E] p-1 rounded-full`}
              disabled={counter === 0}
            >
              <HiOutlineMinus size={18} />
            </button>
            <p className="font-pally-medium text-lg">{counter}</p>
            <button
              onClick={handleIncrement}
              type="button"
              aria-label="Add a ticket"
              aria-disabled={atMax}
              // At the cap it stays clickable so the toast can say why.
              disabled={!canBuy}
              className={`${
                atMax ? "bg-gray-300 cursor-not-allowed" : "bg-destructive"
              } text-white rounded-full p-1`}
            >
              <HiPlus size={18} />
            </button>
          </div>
          <ToolTipComponent
            button={
              <p className="font-pally-regular text-sm destructive">
                Learn more
              </p>
            }
            content={<TicketPlacement text={entryTicket?.ticketPeaks} />}
          />
        </div>
      </div>
      <Button
        onClick={handleEntryTicket}
        variant="destructive"
        size="lg"
        disabled={counter === 0 || !canBuy}
        className="mt-5 w-full py-3"
      >
        Checkout
      </Button>
    </Fragment>
  );
};

export default EntryTicketComponent;
