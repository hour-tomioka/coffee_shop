import api from "./axios";
import type { CartLine, Order, OrderStatus, OrderType } from "../types/order";

// Only send item ids and quantities. The server looks up the prices,
// so a changed price in the browser cannot change the total.
export async function createOrder(orderType: OrderType, cart: CartLine[]) {
  const { data } = await api.post<Order>("/orders", {
    order_type: orderType,
    items: cart.map((line) => ({
      item_id: line.item.item_id,
      quantity: line.quantity,
    })),
  });
  return data;
}

// Orders that are new, preparing or ready, oldest first
export async function getQueue() {
  const { data } = await api.get<Order[]>("/orders");
  return data;
}

export async function updateOrderStatus(orderId: number, status: OrderStatus) {
  const { data } = await api.patch<Order>(`/orders/${orderId}/status`, {
    status,
  });
  return data;
}
