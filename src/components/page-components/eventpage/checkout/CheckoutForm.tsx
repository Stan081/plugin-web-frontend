"use client";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { CheckoutForms, CheckoutFormSchema } from "@/models/auth";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useMe } from "@/pages/api/query/me";
import { PhoneNumberInput } from "@/components/PhoneNumberInput";
import { useEventsContext } from "@/providers/events.provider";
import { getCookie, removeCookie } from "@/lib/cookies";
import { CheckoutProps } from "./CheckoutContactInfo";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Checkout } from "@/pages/api/mutate/tickets/checkout-api";
import { SpinnerOverlay } from "@/tw-components/SpinnerOverlay";

const CheckoutForm = ({ eventId }: CheckoutProps) => {
  const [country, setCountry] = useState<string>("NG");
  const { data: user } = useMe();
  const { tickets, entryData, setFreeEventPayload } = useEventsContext();

  const defaultValues = useMemo(() => ({
    first_name: user?.data?.name?.firstname || "",
    last_name: user?.data?.name?.lastname || "",
    email: user?.data?.email || "",
    phone_number: user?.data?.contact?.phone || "",
    isUpdated: false,
    isEmail: false,
  }), [user]);

  const form = useForm<CheckoutForms>({
    mode: "all",
    defaultValues,
    resolver: yupResolver(CheckoutFormSchema),
  });

  const router = useRouter();
  const {toast} = useToast()
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: (data: any) => Checkout(data),
    onSuccess: (response) => {
      if (response?.data?.paymentLink) {
        try {
          const url = new URL(response.data.paymentLink);
          toast({
            variant: "success",
            title: "Payment link generated successfully",
            description: `${response?.message}`,
          });
          router.push(url.toString());
        } catch (error) {
          toast({
            variant: "destructive",
            title: "Invalid Payment Link",
            description: "The returned payment link is invalid. Please try again.",
          });
        }
      } else if (response?.status === 200) {
        setFreeEventPayload(response?.data);
        router.replace("/payment-success");
      }
      removeCookie("tickets");
      removeCookie("entryTicket");
    },
    onError: (error: any) => {
      if (error?.status === 409) {
        // Someone else got there first: refresh the event so going back shows
        // what's actually left.
        queryClient.invalidateQueries({ queryKey: ["eventID", eventId] });
        toast({
          variant: "destructive",
          title: error?.message,
          description: "Go back to the event to change your tickets.",
        });
        return;
      }
      toast({
        variant: "destructive",
        title: error?.message,
      });
    },
    retry: false,
  });

  const ticketCookie = useMemo(() => getCookie("tickets"), []);
  const entryTicketCookie = useMemo(() => {
    const raw = getCookie("entryTicket");
    return raw ? JSON.parse(raw) : null;
  }, []);

  const handleCountryChange = (country: string) => {
    setCountry(country);
  };

  const onSubmit = useCallback(
    (payload: CheckoutForms) => {
      if (!payload) {
        toast({
          variant: "destructive",
          title: "Please fill in the field",
        });
      }
      if (tickets || entryData) {
        const data = {
          eventId: eventId,
          firstname: payload?.first_name,
          lastname: payload?.last_name,
          email: payload?.email,
          phone: payload?.phone_number || undefined,
          country: country,
          tickets: ticketCookie ? tickets : [entryTicketCookie],
        };

        mutate(data);
      }
    },
    [eventId, tickets, entryData, ticketCookie, entryTicketCookie, country, mutate]
  );

  return (
    <div>
      {isPending && <SpinnerOverlay />}
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4 mt-5"
        >
          <div className="flex gap-4">
            <FormItem className="w-full">
              <FormLabel className="text-[#515A6A]">First name</FormLabel>
              <FormField
                control={form.control}
                name="first_name"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input
                        placeholder="Enter your first name"
                        type="text"
                        id="first_name"
                        className="w-full bg-white font-pally-regular"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </FormItem>
            <FormItem className="w-full">
              <FormLabel className="text-[#515A6A]">Last name</FormLabel>
              <FormField
                control={form.control}
                name="last_name"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input
                        placeholder="Enter your last name"
                        type="text"
                        id="last_name"
                        className="w-full bg-white font-pally-regular"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </FormItem>
          </div>
          <FormItem className="w-full">
            <FormLabel className="text-[#515A6A]">Email address</FormLabel>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      placeholder="youraddress@email.com"
                      type="text"
                      id="email_address"
                      className="w-full bg-white font-pally-regular"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormItem>

          <FormItem>
            <FormLabel className="text-[#515A6A]">Phone number (optional)</FormLabel>
            <FormField
              control={form.control}
              name="phone_number"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <PhoneNumberInput
                      {...field}
                      placeholder="Phone Number"
                      defaultCountry="NG"
                      disabled={isPending}
                      id="phone_number"
                      type="text"
                      aria-disabled={isPending}
                      style={{ outline: "none", border: "none" }}
                      onCountryChange={handleCountryChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormItem>

          <p className="text-sm font-pally-regular text-[#515A6A]">
            By clicking Register, I agree to the Plugin Terms of Service
          </p>

          <Button
            disabled={isPending}
            variant="destructive"
            type="submit"
            className="mt-4"
          >
            Proceed to make payment
          </Button>
        </form>
      </Form>
    </div>
  );
};


export default CheckoutForm;
