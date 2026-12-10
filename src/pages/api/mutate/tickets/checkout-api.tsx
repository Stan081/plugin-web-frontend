import { TICKETS } from "@/lib/constants";
import axios, { AxiosResponse } from "axios";

type CheckoutResponse = {
  status: number;
  message: string;
  data?: any;
};

export const Checkout = async (data: any): Promise<CheckoutResponse> => {
  try {
    const response: AxiosResponse<CheckoutResponse> = await axios.post(
      TICKETS,
      data,
    );
    return response.data;
  } catch (error) {
    // Keep the status: 409 means not enough tickets left, which the form
    // handles differently from other failures.
    const err = new Error(
      error.response?.data?.message || "Could not complete your order. Please try again."
    ) as Error & { status?: number };
    err.status = error.response?.status;
    throw err;
  }
};
