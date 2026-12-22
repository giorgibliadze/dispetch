export const MANAGEMENT_BOOKING_PAGE_SIZE = 50;
// Bound the number of links even when the database contains millions of bookings.
export function bookingPages(page: number, pages: number) {
  return [
    ...new Set(
      [1, pages, page - 2, page - 1, page, page + 1, page + 2].filter(
        (n) => n >= 1 && n <= pages,
      ),
    ),
  ].sort((a, b) => a - b);
}
export function bookingRange(page: number, total: number) {
  return {
    from: total
      ? Math.min((page - 1) * MANAGEMENT_BOOKING_PAGE_SIZE + 1, total)
      : 0,
    to: Math.min(page * MANAGEMENT_BOOKING_PAGE_SIZE, total),
  };
}
