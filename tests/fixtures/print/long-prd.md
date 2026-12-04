# PRD: Willow Library Reservations
> v1 · Approved 2026-12-04 by the library director

## What it is
A reservation website for the public rooms at Willow Library.

## Why
Reservations currently arrive by phone and email. Staff spend time making sure that the two lists agree.

## Who it's for
- Residents reserve rooms for study, interviews and community meetings.
- Desk staff help people who need a booking made for them.

## How it works today
1. The resident calls the library and says when they need a room.
2. The desk checks the shared calendar and asks for a contact address.
3. Staff write the reservation and send a separate confirmation.

## How it will work
1. The resident checks free times on the site.
2. They choose a room and confirm the date.
3. The site saves the reservation and sends the confirmation.

## Who decides
- **Owner:** the library director.
- **Approves the scope:** the library director.
- **Approves the prototype:** the desk supervisor.
- **Accepts it (UAT):** the desk supervisor and two residents try the test list. The director signs it off.
- **Others to involve:** the facilities coordinator reviews room capacity.

## What it must do
- **M1.** A resident can reserve a room on the date they choose.
  - Check: the reservation is visible to staff and a second resident cannot book that same time.
- **M2.** Staff can use the following reservation cases in acceptance testing.

| ID | Scenario | What counts as a pass |
| --- | --- | --- |
| 001 | LPRD001Z A resident opens the site before work and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 002 | LPRD002Z A resident opens the site before work and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 003 | LPRD003Z A resident opens the site before work and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 004 | LPRD004Z A resident opens the site before work and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 005 | LPRD005Z A resident uses the site at lunchtime and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 006 | LPRD006Z A resident uses the site at lunchtime and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 007 | LPRD007Z A resident uses the site at lunchtime and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 008 | LPRD008Z A resident uses the site at lunchtime and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 009 | LPRD009Z A resident chooses a room after school and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 010 | LPRD010Z A resident chooses a room after school and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 011 | LPRD011Z A resident chooses a room after school and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 012 | LPRD012Z A resident chooses a room after school and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 013 | LPRD013Z A resident changes their mind on the train home and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 014 | LPRD014Z A resident changes their mind on the train home and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 015 | LPRD015Z A resident changes their mind on the train home and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 016 | LPRD016Z A resident changes their mind on the train home and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 017 | LPRD017Z A resident uses a phone at the front desk and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 018 | LPRD018Z A resident uses a phone at the front desk and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 019 | LPRD019Z A resident uses a phone at the front desk and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 020 | LPRD020Z A resident uses a phone at the front desk and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 021 | LPRD021Z A resident reserves a room for a Saturday and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 022 | LPRD022Z A resident reserves a room for a Saturday and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 023 | LPRD023Z A resident reserves a room for a Saturday and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 024 | LPRD024Z A resident reserves a room for a Saturday and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 025 | LPRD025Z A resident opens the site before work and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 026 | LPRD026Z A resident opens the site before work and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 027 | LPRD027Z A resident opens the site before work and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 028 | LPRD028Z A resident opens the site before work and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 029 | LPRD029Z A resident uses the site at lunchtime and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 030 | LPRD030Z A resident uses the site at lunchtime and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 031 | LPRD031Z A resident uses the site at lunchtime and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 032 | LPRD032Z A resident uses the site at lunchtime and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 033 | LPRD033Z A resident chooses a room after school and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 034 | LPRD034Z A resident chooses a room after school and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 035 | LPRD035Z A resident chooses a room after school and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 036 | LPRD036Z A resident chooses a room after school and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 037 | LPRD037Z A resident changes their mind on the train home and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 038 | LPRD038Z A resident changes their mind on the train home and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 039 | LPRD039Z A resident changes their mind on the train home and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 040 | LPRD040Z A resident changes their mind on the train home and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 041 | LPRD041Z A resident uses a phone at the front desk and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 042 | LPRD042Z A resident uses a phone at the front desk and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 043 | LPRD043Z A resident uses a phone at the front desk and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 044 | LPRD044Z A resident uses a phone at the front desk and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 045 | LPRD045Z A resident reserves a room for a Saturday and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 046 | LPRD046Z A resident reserves a room for a Saturday and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 047 | LPRD047Z A resident reserves a room for a Saturday and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 048 | LPRD048Z A resident reserves a room for a Saturday and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 049 | LPRD049Z A resident opens the site before work and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 050 | LPRD050Z A resident opens the site before work and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 051 | LPRD051Z A resident opens the site before work and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 052 | LPRD052Z A resident opens the site before work and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 053 | LPRD053Z A resident uses the site at lunchtime and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 054 | LPRD054Z A resident uses the site at lunchtime and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 055 | LPRD055Z A resident uses the site at lunchtime and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 056 | LPRD056Z A resident uses the site at lunchtime and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 057 | LPRD057Z A resident chooses a room after school and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 058 | LPRD058Z A resident chooses a room after school and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 059 | LPRD059Z A resident chooses a room after school and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 060 | LPRD060Z A resident chooses a room after school and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 061 | LPRD061Z A resident changes their mind on the train home and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 062 | LPRD062Z A resident changes their mind on the train home and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 063 | LPRD063Z A resident changes their mind on the train home and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 064 | LPRD064Z A resident changes their mind on the train home and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 065 | LPRD065Z A resident uses a phone at the front desk and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 066 | LPRD066Z A resident uses a phone at the front desk and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 067 | LPRD067Z A resident uses a phone at the front desk and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 068 | LPRD068Z A resident uses a phone at the front desk and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 069 | LPRD069Z A resident reserves a room for a Saturday and picks the Cedar study room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 070 | LPRD070Z A resident reserves a room for a Saturday and picks the Birch interview room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 071 | LPRD071Z A resident reserves a room for a Saturday and picks the Maple meeting room. | The details in the confirmation agree with the date, room and start time shown at the desk. |
| 072 | LPRD072Z A resident reserves a room for a Saturday and picks the Elm reading room. | The details in the confirmation agree with the date, room and start time shown at the desk. |

## What it will NOT do
- Charge for a reservation.
- Change the library's existing room access policy.

## Later
- Add bookings for public talks after the first library branch runs the system.

## Assumptions and risks
- **Assumption:** desk staff have time to check the exercise bookings.
- **Risk:** dates with a library closure must be kept current.

## How we know it worked
- A resident can reserve a room in two minutes and staff can find the reservation immediately.

## Dates and budget
- **Dates:** the desk supervisor schedules acceptance testing in December.
- **Budget:** the library director covers staff time and existing hosting.

LPRDENDZ The desk supervisor counts all reservation records above before signing.
