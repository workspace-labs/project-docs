# IT document: Cedar Clinic Booking
> v1 · Approved 2026-10-10 by the clinic manager

## At a glance
- Answered by: The IT lead
- **Edge at the front desk** Test the reception screens in Microsoft Edge.
- **No admin rights** The IT lead installs any extra tools.
- **Clinic's own server** The system runs in Docker on the clinic's server inside the country.
- **One open choice** The text-message provider needs IT approval.

## Tools allowed
- **Which tools are already on the computer the developer will use?** Node.js and Git.
- **Who can install more tools?** Only the IT lead. The developer's request for computer admin rights was refused.

## Contact and requests
- **Who handles requests, and how do we send them?** Email the clinic's IT lead. The IT lead approves outside services.
- **Who is named as the business owner?** The clinic manager.
- **How long do requests take?** Server account: one working day. Outside service review: five working days after IT receives the provider's terms.

## Browser
- **Which browser does the front desk use?** Microsoft Edge. It updates automatically on the reception computers.

## Servers
- **Where will it run, and who runs it?** On the clinic's own server inside the country. The IT lead maintains it.
- **Can real appointments go into the test copy?** No. Use made-up appointments.

## Login
- **How must the front desk sign in?** With the clinic's Microsoft 365 accounts. Patients sign in separately with a code by text.

## Source code and deploy
- **Who owns the code and where is it kept?** The clinic owns it. Keep it in the clinic's private Git repository.
- **What should IT receive at handover?** The code and setup steps, the front desk, admin and API guides, and server keys given directly to the IT lead.

## Docker and containers
- **Does IT allow and use Docker?** Yes. The booking system runs in Docker on the clinic server.

## Other project needs
- TBD: the text-message provider. Decided when the IT lead approves a provider that keeps patient data in the country and confirms its terms for keeping and using phone numbers and messages.

## Request tracking

| What we need | Why | Who in IT | Asked on | Received on | Status |
|---|---|---|---|---|---|
| Server account | Prepare a test copy | IT lead | 2026-10-09 | 2026-10-10 | received |
| Computer admin rights | Install tools | IT lead | 2026-10-09 | — | refused |
| Text provider approval | Send codes and reminders | IT lead | 2026-10-09 | — | waiting |
