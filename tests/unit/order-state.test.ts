import { describe, expect, it } from "vitest";
import {
  ORDER_STATUS_LABELS,
  canTransitionOrderStatus,
  getAllowedOrderTransitions,
  OrderStateError,
  transitionOrderStatus
} from "@/features/orders/state-machine";

describe("order state machine", () => {
  it("allows explicit forward transitions", () => {
    expect(canTransitionOrderStatus("PENDING", "CONFIRMED")).toBe(true);
    expect(transitionOrderStatus("CONFIRMED", "PROCESSING")).toBe("PROCESSING");
  });

  it("rejects invalid status jumps", () => {
    expect(() => transitionOrderStatus("PENDING", "DELIVERED")).toThrow(OrderStateError);
  });

  it("returns allowed transitions as a defensive copy and marks terminal states empty", () => {
    const pendingNext = getAllowedOrderTransitions("PENDING");
    expect(pendingNext).toEqual(["CONFIRMED", "CANCELLED"]);
    pendingNext.push("SHIPPED");
    expect(getAllowedOrderTransitions("PENDING")).toEqual(["CONFIRMED", "CANCELLED"]);
    expect(getAllowedOrderTransitions("CANCELLED")).toEqual([]);
    expect(getAllowedOrderTransitions("REFUNDED")).toEqual([]);
    expect(getAllowedOrderTransitions("FAILED_DELIVERY")).toEqual(["CONFIRMED", "CANCELLED"]);
    expect(ORDER_STATUS_LABELS.OUT_FOR_DELIVERY).toBe("Out for Delivery");
  });
});

