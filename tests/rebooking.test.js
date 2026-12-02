
import { seedTrain } from "./helpers.js";

let booking;

beforeAll(async () => {
  localStorage.setItem("loggedIn", "true");
  booking = await import("../Booking/booking.js");
});

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("loggedIn", "true");

  seedTrain({
    departureDate: new Date(
      Date.now() + 86400000
    ).toISOString()
  });
});

function getStoredSchedule() {
  return JSON.parse(
    localStorage.getItem("trainSchedules")
  )[0];
}

function getStoredBookings() {
  return JSON.parse(localStorage.getItem("bookings"));
}

function createBooking(tickets = 5) {
  const result = booking.bookTickets(
    "1001", tickets, "Test Passenger", "P001"
  );

  expect(result.success).toBe(true);
  return result.booking;
}

// ==========================================
// 1. REBOOK EXISTING TICKET - FUNCTIONAL TESTS
// ==========================================

describe("rebookExistingTicket", () => {

  test("FT-23: Successfully add tickets to an existing booking", () => {
    const original = createBooking();

    const result = booking.rebookExistingTicket(
      original.id, 3
    );

    expect(result.success).toBe(true);
    expect(result.booking.seat).toBe(8);
    expect(result.booking.totalPrice).toBe(1200);
    expect(result.bookingId).toBe(original.id);
    expect(getStoredSchedule().availableSeats).toBe(92);
    expect(getStoredBookings()).toEqual([result.booking]);
  });

  test("FT-24: Rebook all remaining available seats", () => {
    const original = createBooking();

    const result = booking.rebookExistingTicket(
      original.id, 95
    );

    expect(result.success).toBe(true);
    expect(result.booking.seat).toBe(100);
    expect(result.booking.totalPrice).toBe(15000);
    expect(getStoredSchedule().availableSeats).toBe(0);
    expect(getStoredSchedule().status).toBe("Sold Out");
  });

  test("FT-25: Reject a nonexistent booking ID", () => {
    const result = booking.rebookExistingTicket(
      "invalid-id", 2
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Booking ID not found.");
    expect(getStoredSchedule().availableSeats).toBe(100);
    expect(getStoredBookings()).toHaveLength(0);
  });

  test("FT-26: Reject a fully cancelled booking", () => {
    const original = createBooking();

    booking.cancelBooking(original.id, 5);

    const result = booking.rebookExistingTicket(
      original.id, 2
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe(
      "This booking is fully cancelled. Please create a new booking."
    );
    expect(getStoredSchedule().availableSeats).toBe(100);
    expect(getStoredBookings()[0].status).toBe("Cancelled");
  });

  test("FT-27: Reject rebooking when schedule is missing", () => {
    const original = createBooking();

    localStorage.removeItem("trainSchedules");

    const result = booking.rebookExistingTicket(
      original.id, 2
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Schedule not found.");
    expect(getStoredBookings()[0]).toEqual(original);
  });

  test("FT-28: Reject tickets exceeding available seats", () => {
    const original = createBooking();

    const result = booking.rebookExistingTicket(
      original.id, 96
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe(
      "Not enough seats. Available: 95"
    );
    expect(getStoredSchedule().availableSeats).toBe(95);
    expect(getStoredBookings()[0]).toEqual(original);
  });

  test("FT-29: Reject negative additional tickets", () => {
    const original = createBooking();

    const result = booking.rebookExistingTicket(
      original.id, -2
    );

    expect(result.success).toBe(false);
    expect(getStoredSchedule().availableSeats).toBe(95);
    expect(getStoredBookings()[0]).toEqual(original);
  });

  test("FT-30: Reject zero additional tickets", () => {
    const original = createBooking();

    const result = booking.rebookExistingTicket(
      original.id, 0
    );

    expect(result.success).toBe(false);
    expect(getStoredSchedule().availableSeats).toBe(95);
    expect(getStoredBookings()[0]).toEqual(original);
  });
});

// ==========================================
// 2. CANCEL BOOKING - FUNCTIONAL TESTS
// ==========================================

describe("cancelBooking", () => {

  test("FT-31: Successfully cancel part of a booking", () => {
    const original = createBooking();

    const result = booking.cancelBooking(
      original.id, 2
    );

    expect(result.success).toBe(true);
    expect(result.booking.seat).toBe(3);
    expect(result.booking.totalPrice).toBe(450);
    expect(result.booking.status).toBe("Confirmed");
    expect(getStoredSchedule().availableSeats).toBe(97);
    expect(getStoredBookings()).toEqual([result.booking]);
  });

  test("FT-32: Successfully cancel all booked tickets", () => {
    const original = createBooking();

    const result = booking.cancelBooking(
      original.id, 5
    );

    expect(result.success).toBe(true);
    expect(result.booking.seat).toBe(0);
    expect(result.booking.totalPrice).toBe(0);
    expect(result.booking.status).toBe("Cancelled");
    expect(getStoredSchedule().availableSeats).toBe(100);
    expect(getStoredSchedule().status).toBe("Available");
  });

  test("FT-33: Reject cancellation of a nonexistent booking", () => {
    const result = booking.cancelBooking(
      "invalid-id", 2
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Booking ID not found.");
    expect(getStoredBookings()).toHaveLength(0);
  });

  test("FT-34: Reject cancellation when schedule is missing", () => {
    const original = createBooking();

    localStorage.removeItem("trainSchedules");

    const result = booking.cancelBooking(
      original.id, 2
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe(
      "Train schedule not found."
    );
    expect(getStoredBookings()[0]).toEqual(original);
  });

  test("FT-35: Reject cancellation exceeding booked seats", () => {
    const original = createBooking();

    const result = booking.cancelBooking(
      original.id, 6
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe(
      "You only booked 5 seats."
    );
    expect(getStoredSchedule().availableSeats).toBe(95);
    expect(getStoredBookings()[0]).toEqual(original);
  });

  test("FT-36: Reject negative cancellation tickets", () => {
    const original = createBooking();

    const result = booking.cancelBooking(
      original.id, -2
    );

    expect(result.success).toBe(false);
    expect(getStoredSchedule().availableSeats).toBe(95);
    expect(getStoredBookings()[0]).toEqual(original);
  });

  test("FT-37: Reject zero cancellation tickets", () => {
    const original = createBooking();

    const result = booking.cancelBooking(
      original.id, 0
    );

    expect(result.success).toBe(false);
    expect(getStoredSchedule().availableSeats).toBe(95);
    expect(getStoredBookings()[0]).toEqual(original);
  });
});

// ==========================================
// 3. UPDATE SCHEDULE - FUNCTIONAL TESTS
// ==========================================

describe("updateScheduleInStorage", () => {

  test("FT-38: Successfully update an existing schedule", () => {
    const updated = {
      ...getStoredSchedule(),
      availableSeats: 80,
      ticketPrice: 200
    };

    booking.updateScheduleInStorage(updated);

    expect(getStoredSchedule()).toEqual(updated);
  });

  test("FT-39: Ignore updates for a nonexistent schedule", () => {
    const original = getStoredSchedule();

    booking.updateScheduleInStorage({
      ...original,
      id: "9999",
      availableSeats: 50
    });

    expect(getStoredSchedule()).toEqual(original);

    expect(JSON.parse(
      localStorage.getItem("trainSchedules")
    )).toHaveLength(1);
  });

  test("FT-40: Handle numeric and string schedule IDs", () => {
    const updated = {
      ...getStoredSchedule(),
      id: 1001,
      availableSeats: 70
    };

    booking.updateScheduleInStorage(updated);

    expect(getStoredSchedule()).toEqual(updated);
  });

  test("FT-41: Handle missing schedule storage", () => {
    localStorage.removeItem("trainSchedules");

    expect(() => {
      booking.updateScheduleInStorage({
        id: "1001",
        availableSeats: 50
      });
    }).not.toThrow();

    expect(
      localStorage.getItem("trainSchedules")
    ).toBeNull();
  });

  test("FT-42: Update one schedule without affecting other schedules", () => {
    const first = getStoredSchedule();

    const second = {
      ...first,
      id: "1002",
      trainName: "Riyadh - Jeddah"
    };

    localStorage.setItem(
      "trainSchedules",
      JSON.stringify([first, second])
    );

    const updated = {
      ...first,
      availableSeats: 60
    };

    booking.updateScheduleInStorage(updated);

    const schedules = JSON.parse(
      localStorage.getItem("trainSchedules")
    );

    expect(schedules).toEqual([updated, second]);
  });
});
