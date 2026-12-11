# PRD: Equipment lending
> v2 · Approved 2026-12-11 by Reviewer

## What it is

The lending desk already checks out equipment from a shared cabinet. This change lets the desk reserve
individual items ahead of a visit and gives visitors a clear record of due dates and returns. The
cabinet remains the source for the physical inventory, and every transaction still belongs to one
equipment record. Staff can continue to lend an item at the desk when nobody has reserved it first.

## Why

A visitor sometimes arrives for their appointment to learn that the equipment they need is already on
loan. The desk can record the request in its daybook, but a colleague opening tomorrow may have to read
several notes to find out which reservations are still open. A single calendar makes this check easier
for people working at either desk and shows visitors when they can come back.

The lending record must still explain when an item was issued, who took it and when it came back.
Someone looking back after a weekend should be able to reconcile the cabinet count with the record
without asking a colleague to reconstruct the order of events.

## Who it's for

- **Desk attendant**: reserves items, checks them out and records returns.
- **Visitor**: finds equipment for a booked appointment.
- **Inventory coordinator**: reconciles cabinet stock against desk records.
- **Service manager**: checks complaints about missing or overdue equipment.

## How it works today

1. A visitor asks whether an item is available.
2. The desk attendant opens the lending record and checks the cabinet count against it.
3. An item that is unavailable is noted in the daybook for a colleague on the next shift to follow up.
4. The attendant collects the item, verifies the equipment label and links the loan to the visitor.
5. The lending record shows the due date, equipment number and the attendant who handled the request.
6. At return, the attendant looks up the equipment number, checks the item and closes the open loan.

## How it will work

1. A visitor supplies an equipment type and appointment time when they contact the desk.
2. The attendant opens the calendar and sees units that are free through the end of the appointment.
3. The attendant reserves one unit so another desk cannot issue it for the same time.
4. When the visitor arrives, the attendant compares the equipment label with the reserved equipment
   number and confirms the start and end times from the calendar.
5. The visitor receives the due date at checkout and can use it to plan the next day's visit.
6. The desk attendant records any damage before closing the loan and releasing the item back into
   stock for reservations.
7. After closing, the daily list shows which items remain reserved, borrowed or available.

## Who decides

- **Owner**: The service manager resolves disagreements about reservation windows and signs off after observing a normal shift handover, a missed collection and a completed loan at both desks.

## What it must do

- **M1.** REQ01 Staff can find a current loan using only the equipment number on its label.
  - Check: Search for the printed label and compare the borrower and due date. QA01
- **M2.** REQ02 An attendant can reserve a single available item for an appointment window. (changes)
  - Check: Reserve a free unit, log in at the other desk and check that the same time is now blocked. QA02
- **M3.** REQ03 A checkout can start directly from an active reservation. (changes)
  - Check: Open a reservation and issue the item without entering its equipment number again. QA03
- **M4.** REQ04 The desk releases a reservation when the visitor cancels. (changes)
  - Check: Cancel a booking and reserve the same item from the other desk. QA04
- **M5.** REQ05 A desk attendant can record whether returned equipment has visible damage.
  - Check: Record a cracked cover on return and open the return record. QA05
- **M6.** REQ06 Attendants can see the item label, visitor reference, issue time and due date in a single loan record after checkout.
  - Check: Issue an item and compare each field with the entry made at the desk. QA06
- **M7.** REQ07 An attendant can end a loan only after confirming which unit was returned. If there are several matching units in the cabinet, the lending record identifies each of them by its own label.
  - Check: Try to return a second unit with the same description and verify the first loan stays open. QA07
- **M8.** REQ08 A visitor who misses an appointment does not need a new equipment record before the desk can reserve the same item for another date.
  - Check: Move an uncollected booking to next week and compare the equipment label. QA08
- **M9.** REQ09 A logged-in attendant can see the bookings for their desk at the start of a shift.
  - Check: Open the morning list from the lending counter and confirm its desk. QA09
- **M10.** REQ10 A late pickup keeps its original due date. (changes)
  - Check: Check out late and compare dates. QA10
- **M11.** REQ11 The desk can lend equipment that nobody has reserved. (works today)
  - Check: Check out an unreserved item and confirm that a second desk sees the active loan. QA11
- **M12.** REQ12 When the cabinet count and the availability list disagree, the attendant can flag the equipment record for someone to check before the next shift. The flag keeps the equipment label and the date it was raised. An inventory coordinator can open the original loan and the flag together to decide whether an item is still missing or was already returned.
  - Check: Raise a count flag while a loan is open, return the item at the second desk and check the coordinator still sees the loan and flag together. QA12
- **M13.** REQ13 An attendant can view the reservations that have expired. (changes)
  - Check: Open a completed day's list and verify that it distinguishes expired reservations from collected ones. QA13

## What it will NOT do

- Deliver equipment off site.
- Charge a fee.
- Replace cabinets.
- Change which desks can issue specialist equipment to visiting groups.
- Transfer loan histories into a second inventory system owned by another department.
- Match anonymous visits to a visitor account without staff help.
- Automatically cancel a visitor's appointment.

## Later

- Send an optional reminder on the morning of pickup.
- Add filters for the equipment category.
- Show which cabinet contains equipment at other sites.
- Record the reason for an exchange when a visitor returns one item and wants another model.
- Consider a mode for shared cabinets used by several independently scheduled groups. Before that work starts, confirm how the groups handle losses, who gets to decide when an item is unavailable and whose inventory record must be updated once a day closes.

## Assumptions and risks

- **Assumption**: The equipment label can be read while an item sits in the cabinet. RISK01
- **Assumption**: The service manager can nominate a substitute before long absences. RISK02
- **Risk**: The daybook may list a reservation against a damaged item. Before moving it to the calendar, an attendant should check the last return record and confirm which usable unit the visitor expects to collect from the desk. RISK03
- **Risk**: If both desks try to lend the last unit, a delayed update may show it as available. RISK04
- **Assumption**: Visitors bring the reference used to create the current appointment with them. RISK05
- **Risk**: A label copied from an older unit could lead to returning the wrong item even if both units look identical. RISK06
- **Assumption**: Equipment can only be issued during staffed hours, and the two desks use the same closing time unless a service manager explicitly changes it for a particular appointment. RISK07
- **Risk**: An item shown as borrowed might already be locked in the drop box because the night shift could not reach the lending desk to register the return. RISK08
- **Risk**: A late collection changes staffing needs at the desk without shifting the due date. RISK09
- **Risk**: Before a break, an attendant may begin checkout and leave the record open for a colleague to confirm the physical unit. The colleague needs enough information to finish it. RISK10
- Visitors with several appointments on one day must be able to request the same type more than once. RISK11

## How we know it worked

- OUTCOMESTART Both desks can show who has the last free unit in **under two minutes**, including time to find it. OUTCOMEEND

## Dates and budget

- **Dates**: Schedule the first desk walk-through during a normal opening shift.
  - Orientation DATEONE: 2026-12-14 (fixed).
  - Trial DATETWO: 2026-12-18 (can move).
- **Budget**: Use the existing cabinet and printed labels.
