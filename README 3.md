# Air Ticketing System (Multi-Airline) — Phone Friendly

This is a demo web app you can run **directly on your phone** (no laptop needed).

## How to open on your phone
1. Download the ZIP to your phone and unzip it.
2. Open `index.html` in your mobile browser (Chrome or Safari).
3. Search flights, pick a flight, choose seats, fill passenger info, and confirm.
4. Your bookings are saved to your phone (localStorage).

## Features
- Search flights across multiple airlines (mock data in `data/flights.sample.json`).
- Filters by date, airline, cabin; sort by price, depart time, or duration.
- Seat map (A–F x 10 rows) with taken seats.
- Booking flow and persistent booking list.
- PWA-ready: Add to Home Screen (works best when hosted).

## Tech
- Pure HTML, CSS, JavaScript (no backend).
- JSON file as a mock database (easily replace with a real API later).
- Service worker + manifest for PWA basics.

## Upgrade ideas (for defence)
- Real backend (Flask/Node) + database (SQLite/MySQL).
- Authentication, e-ticket PDF, and email/WhatsApp notifications.
- Payments integration and real airline APIs.
