export function seedTrain(overrides = {}) {
  const train = {
    id: "1001",
    trainName: "Riyadh - Dammam",
    seatCapacity: 100,
    availableSeats: 100,
    ticketPrice: 150,
    ...overrides
  };
  localStorage.setItem("trainSchedules", JSON.stringify([train]));
  localStorage.setItem("bookings", "[]");
  return train;
}