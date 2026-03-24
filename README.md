# Bounty-Hunters

## Project Overview

Bounty-Hunters is a student project built to help users explore career paths, get course recommendations, chat with an AI assistant, and generate study plans. The project has a simple frontend and a Node.js backend.

## Features

- Career recommendation based on user input
- Study planner for organizing syllabus topics
- AI chat assistant for basic guidance
- Solo leveling style progress section for engagement

## Technologies Used

- HTML
- CSS
- JavaScript
- Node.js
- Express.js

## Project Structure

- `index.html` - main frontend page
- `style.css` - styling for the frontend
- `script.js` - frontend logic
- `backend/app.js` - backend server
- `backend/data/chatbot_knowledge.json` - chatbot data

## How to Run the Project

1. Install dependencies:

```powershell
npm install
```

2. Start the backend server:

```powershell
npm start
```

3. Start a local server for the frontend:

```powershell
python -m http.server 3000 --bind 127.0.0.1
```

4. Open the project in your browser:

```text
http://127.0.0.1:3000/index.html
```

## API Endpoints

- `GET /health` - checks whether the backend is running
- `POST /api/recommend` - returns course and career recommendations
- `POST /api/study-plan` - creates a study plan
- `POST /api/chat` - sends a message to the chatbot

## Future Improvements

- Add user authentication
- Improve chatbot knowledge and responses
- Store user progress in a database
- Deploy frontend and backend online

## Author

This project was created as a student project for learning and practice.
