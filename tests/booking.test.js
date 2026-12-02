
import { seedTrain } from "./helpers.js";

let booking;

// Load the booking module with an authenticated session
beforeAll(async () => {
  localStorage.setItem("loggedIn", "true");
  booking = await import("../Booking/booking.js");
});

// Reset test data before every test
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

// ==========================================
// 1. BOOK TICKETS - FUNCTIONAL TESTS
// ==========================================

describe("bookTickets", () => {

  test("FT-01: Successfully book valid tickets", () => {
    const result = booking.bookTickets(
      "1001", 2, "Test Passenger", "P001"
    );

    expect(result.success).toBe(true);
    expect(result.booking).toMatchObject({
      seat: 2,
      totalPrice: 300,
      status: "Confirmed",
      passengerId: "P001"
    });

    expect(getStoredSchedule().availableSeats).toBe(98);
    expect(getStoredBookings()).toEqual([result.booking]);
  });

  test("FT-02: Book all available seats", () => {
    const result = booking.bookTickets(
      "1001", 100, "Test Passenger", "P001"
    );

    expect(result.success).toBe(true);
    expect(getStoredSchedule().availableSeats).toBe(0);
    expect(result.booking.totalPrice).toBe(15000);
    expect(getStoredBookings()).toHaveLength(1);
  });

  test("FT-03: Reject a nonexistent train", () => {
    const result = booking.bookTickets(
      "9999", 2, "Test Passenger", "P001"
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Train schedule not found");
    expect(getStoredBookings()).toHaveLength(0);
    expect(getStoredSchedule().availableSeats).toBe(100);
  });

  test("FT-04: Reject a missing passenger name", () => {
    const result = booking.bookTickets(
      "1001", 2, "", "P001"
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Passenger name is required");
    expect(getStoredBookings()).toHaveLength(0);
    expect(getStoredSchedule().availableSeats).toBe(100);
  });

  test("FT-05: Reject a missing passenger ID", () => {
    const result = booking.bookTickets(
      "1001", 2, "Test Passenger", ""
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Passenger ID is required");
    expect(getStoredBookings()).toHaveLength(0);
    expect(getStoredSchedule().availableSeats).toBe(100);
  });

  test("FT-06: Reject zero tickets", () => {
    const result = booking.bookTickets(
      "1001", 0, "Test Passenger", "P001"
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe(
      "Number of tickets must be greater than 0"
    );
    expect(getStoredBookings()).toHaveLength(0);
    expect(getStoredSchedule().availableSeats).toBe(100);
  });

  test("FT-07: Reject negative tickets", () => {
    const result = booking.bookTickets(
      "1001", -5, "Test Passenger", "P001"
    );

    expect(result.success).toBe(false);
    expect(getStoredBookings()).toHaveLength(0);
    expect(getStoredSchedule().availableSeats).toBe(100);
  });

  test("FT-08: Reject fractional tickets", () => {
    const result = booking.bookTickets(
      "1001", 2.5, "Test Passenger", "P001"
    );

    expect(result.success).toBe(false);
    expect(getStoredBookings()).toHaveLength(0);
    expect(getStoredSchedule().availableSeats).toBe(100);
  });

  test("FT-09: Reject booking more than available seats", () => {
    const result = booking.bookTickets(
      "1001", 101, "Test Passenger", "P001"
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Not enough seats available");
    expect(getStoredBookings()).toHaveLength(0);
    expect(getStoredSchedule().availableSeats).toBe(100);
  });

  test("FT-10: Reject a departed train", () => {
    seedTrain({
      departureDate: new Date(
        Date.now() - 86400000
      ).toISOString()
    });

    const result = booking.bookTickets(
      "1001", 2, "Test Passenger", "P001"
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe(
      "Cannot book a train that has already departed"
    );
    expect(getStoredBookings()).toHaveLength(0);
    expect(getStoredSchedule().availableSeats).toBe(100);
  });
});

// ==========================================
// 2. CHECK AVAILABILITY - FUNCTIONAL TESTS
// ==========================================

describe("checkAvailability", () => {

  test("FT-11: Schedule has available seats", () => {
    const result = booking.checkAvailability({
      availableSeats: 50
    });

    expect(result).toEqual({
      available: true,
      message: "Seats available"
    });
  });

  test("FT-12: Schedule is sold out", () => {
    const result = booking.checkAvailability({
      availableSeats: 0
    });

    expect(result).toEqual({
      available: false,
      message: "Sold Out"
    });
  });

  test("FT-13: Schedule does not exist", () => {
    const result = booking.checkAvailability(null);

    expect(result).toEqual({
      available: false,
      message: "Schedule not found"
    });
  });
});

// ==========================================
// 3. GET SCHEDULE BY ID - FUNCTIONAL TESTS
// ==========================================

describe("getScheduleById", () => {

  test("FT-14: Retrieve an existing schedule", () => {
    const result = booking.getScheduleById("1001");

    expect(result).toEqual(getStoredSchedule());
  });

  test("FT-15: Search for a nonexistent schedule", () => {
    const result = booking.getScheduleById("9999");

    expect(result).toBeUndefined();
  });

  test("FT-16: Handle numeric IDs and extra whitespace", () => {
    const train = seedTrain({ id: 1001 });

    const result = booking.getScheduleById(" 1001 ");

    expect(result).toEqual(train);
  });

  test("FT-17: Search when no schedules exist", () => {
    localStorage.removeItem("trainSchedules");

    const result = booking.getScheduleById("1001");

    expect(result).toBeUndefined();
  });
});

describe("Additional booking scenarios", () => {

  test("BK-18: Book using the selected passenger", () => {
    localStorage.setItem(
      "selectedPassengerName", "Test Passenger"
    );

    const result = booking.bookTickets(
      "1001", 2, "Passenger", "P001"
    );

    expect(result.success).toBe(true);
    expect(result.booking.passengerName)
      .toBe("Test Passenger");
    expect(getStoredSchedule().availableSeats).toBe(98);
  });

  test("BK-19: Reject booking without a selected passenger", () => {
    localStorage.removeItem("selectedPassengerName");

    const result = booking.bookTickets(
      "1001", 2, "Passenger", "P001"
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Passenger name is required");
    expect(getStoredBookings()).toHaveLength(0);
  });

  test("BK-20: Reject booking when schedules storage is empty", () => {
    localStorage.removeItem("trainSchedules");

    const result = booking.bookTickets(
      "1001", 2, "Test Passenger", "P001"
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Train schedule not found");
    expect(getStoredBookings()).toHaveLength(0);
  });

  test("BK-21: Create booking history when storage is missing", () => {
    localStorage.removeItem("bookings");

    const result = booking.bookTickets(
      "1001", 2, "Test Passenger", "P001"
    );

    expect(result.success).toBe(true);
    expect(getStoredBookings()).toEqual([result.booking]);
    expect(getStoredSchedule().availableSeats).toBe(98);
  });

  test("BK-22: Reject an undefined passenger name", () => {
    const result = booking.bookTickets(
      "1001", 2, undefined, "P001"
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Passenger name is required");
    expect(getStoredBookings()).toHaveLength(0);
  });
});
