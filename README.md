# 🌴 Tumakuru Tourism — Fullstack Web App

A complete tourism website for Tumakuru, Karnataka, India.

## Tech Stack
- **Backend**: Python Flask + SQLite
- **Frontend**: HTML5, CSS3, Bootstrap 5, Vanilla JS
- **Database**: SQLite (auto-initialized)

## Features
- 🏛️ 12 tourist places with detail modals
- ⭐ Live review & rating system (persisted to DB)
- 🍽️ Local food guide (10 dishes)
- 🏨 Hotel listings with filters
- 📅 Upcoming events
- 🗺️ Trip itinerary plans
- 📞 Emergency contacts
- 🔍 Search + filter + sort places
- 📬 Newsletter subscription
- 📱 Fully responsive design

## Setup & Run

```bash
# Install dependencies
pip install flask PyJWT werkzeug

# Run the server
python3 app.py
```

Then open: http://localhost:5000

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/places | All tourist places (filter: category, search, sort) |
| GET | /api/places/:id | Single place with reviews |
| POST | /api/reviews | Submit a review |
| GET | /api/foods | Local food items |
| GET | /api/hotels | Hotels (filter: category) |
| GET | /api/events | Upcoming events |
| GET | /api/itineraries | Trip plans |
| GET | /api/contacts | Emergency contacts |
| GET | /api/stats | Site statistics |
| POST | /api/subscribe | Newsletter subscribe |

## Project Structure
```
tumakuru-fullstack/
├── app.py              # Flask server + API routes
├── requirements.txt    # Python dependencies
├── data/
│   └── tumakuru.db     # SQLite database (auto-created)
└── static/
    ├── index.html      # Main frontend
    ├── css/
    │   └── style.css   # All styles
    └── js/
        └── app.js      # API calls + rendering
```
