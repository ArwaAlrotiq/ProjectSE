import { seedTrain } from "./helpers.js";
import { simpleHash } from "../Login/encryption.js";

let booking;
beforeAll(async () => {
  localStorage.setItem("loggedIn", "true");
  booking = await import("../Booking/booking.js");
});

test("performance: 200 bookings on a 5000-seat train finish in under 2 seconds", () => {
  localStorage.clear();
  localStorage.setItem("loggedIn", "true");
  seedTrain({ seatCapacity: 5000, availableSeats: 5000 });
  const start = performance.now();
  for (let i = 0; i < 200; i++) {
    booking.bookTickets("1001", 1, "Noura", "P" + i);
  }
  expect(performance.now() - start).toBeLessThan(2000);
});

test("performance: hashing a 10,000-character string is fast", () => {
  const start = performance.now();
  simpleHash("a".repeat(10000));
  expect(performance.now() - start).toBeLessThan(50);
});

test("reliability: 200 bookings never make availableSeats negative", () => {
  localStorage.clear();
  localStorage.setItem("loggedIn", "true");
  seedTrain({ availableSeats: 50 });
  for (let i = 0; i < 200; i++) booking.bookTickets("1001", 1, "Noura", "P" + i);
  expect(JSON.parse(localStorage.getItem("trainSchedules"))[0].availableSeats).toBe(0);
});

test("security: stored password hash is not equal to the plain password", () => {
  expect(simpleHash("admin123")).not.toBe("admin123");
});

test("reliability: booking then cancelling restores the original seats", () => {
  localStorage.clear();
  localStorage.setItem("loggedIn", "true");
  seedTrain({ availableSeats: 100 });
  const b = booking.bookTickets("1001", 5, "Noura", "P1").booking;
  booking.cancelBooking(b.id, 5);
  expect(JSON.parse(localStorage.getItem("trainSchedules"))[0].availableSeats).toBe(100);
});