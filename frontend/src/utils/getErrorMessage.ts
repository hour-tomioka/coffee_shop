import { isAxiosError } from "axios";

export function getErrorMessage(error: unknown) {
  if (
    isAxiosError<{ message?: string }>(error) &&
    error.response?.data?.message
  ) {
    return error.response.data.message;
  }
  return "Something went wrong. Please try again.";
}
