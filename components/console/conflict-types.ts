// ── Names people see for each kind of conflict ────────────
export const CONFLICT_NAMES: Record<string, string> = {
  double_book: "Double-booked",                                          // two guests, same nights
  duplicate: "Entered twice",                                            // same guest and nights, two entries
  price_mismatch: "Unusual price",                                       // more than 25% off the normal price
  gap: "Empty nights",                                                   // 2 or 3 nights between guests
  orphan_night: "Single empty night",                                    // 1 night between guests
};
