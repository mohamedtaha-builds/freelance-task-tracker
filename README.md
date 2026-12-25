# Freelance Task Tracker

[Live Demo](https://mohamedtaha-builds.github.io/freelance-task-tracker/)

![Freelance Task Tracker Preview](./preview.png)

A lightweight, Arabic RTL dashboard for organizing freelance work, tracking time, and keeping completed-task payouts visible.

## Features

- Arabic right-to-left interface with a responsive layout.
- Add, edit, and delete tasks with client, freelancer, category, dates, hourly rate, and currency.
- Filter tasks by status or category, or search by task, client, and freelancer.
- Start and stop per-task timers; tracked time is saved locally and does not calculate earnings.
- Each task gets a fixed agreed payout, defaulting to its hourly-rate amount when created. Its payout is included in the summary only when the task is completed, and removed if the task is reopened.
- Separate USD and EGP payout totals; amounts are not converted between currencies.
- Task data persists in the browser using `localStorage`.

## Tech stack

- HTML5
- CSS3
- Vanilla JavaScript

No dependencies, build tools, or installation are required.

## Run

Open `index.html` in a modern browser.

Alternatively, from the project directory, start a local static server:

```powershell
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).