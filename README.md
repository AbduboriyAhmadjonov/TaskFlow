# TaskFlow

A full-stack Kanban-style task management application built with React and NestJS.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

<!-- Add a screenshot of your app here -->
<!-- ![TaskFlow Screenshot](screenshot.png) -->

## Features

- **User Authentication** -- Register and log in with JWT-based auth
- **Kanban Board** -- Organize tasks across TODO, In Progress, and Done columns
- **Task Management** -- Create, edit, and delete tasks with titles, descriptions, priorities, and due dates
- **Priority Levels** -- Assign Low, Medium, High, or Highest priority to tasks
- **Drag-and-drop Status** -- Move tasks between columns with status dropdowns
- **Responsive Design** -- Works on desktop and mobile screens

## Tech Stack

| Layer     | Technology                         |
|-----------|------------------------------------|
| Frontend  | React 19, TypeScript, Tailwind CSS |
| Backend   | NestJS 11, TypeScript, Mongoose    |
| Database  | MongoDB                            |
| Auth      | JWT + Passport                     |
| Build     | Vite, Docker                       |
| CI/CD     | GitHub Actions                     |

## Getting Started

### Prerequisites

- Node.js 20+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas))

### Local Development

1. **Clone the repository**

   ```bash
   git clone https://github.com/<your-username>/TaskFlow.git
   cd TaskFlow
   ```

2. **Set up the backend**

   ```bash
   cd backend
   cp .env.example .env    # Edit .env with your MongoDB URI and JWT secret
   npm install
   npm run dev
   ```

3. **Set up the frontend**

   ```bash
   cd frontend
   cp .env.example .env    # Edit if your backend runs on a different port
   npm install
   npm run dev
   ```

4. Open **http://localhost:5173** in your browser

### Docker

Spin up the entire stack with one command:

```bash
docker compose up --build
```

This starts MongoDB, the backend API, and the frontend. Open **http://localhost:3000**.

## Project Structure

```
TaskFlow/
├── backend/                 # NestJS API
│   └── src/
│       ├── auth/            # Authentication (JWT, Passport)
│       ├── boards/          # Board CRUD
│       ├── tasks/           # Task CRUD
│       └── users/           # User schema
├── frontend/                # React SPA
│   └── src/
│       ├── api/             # Axios client
│       ├── components/      # Column, TaskCard
│       ├── pages/           # Login, Register, Dashboard
│       └── types/           # TypeScript interfaces
├── docker-compose.yml
└── .github/workflows/ci.yml # CI pipeline
```

## API Endpoints

| Method | Endpoint                  | Description         | Auth |
|--------|---------------------------|---------------------|------|
| POST   | `/auth/register`          | Register a user     | No   |
| POST   | `/auth/login`             | Log in              | No   |
| GET    | `/auth/me`                | Current user info   | Yes  |
| POST   | `/boards`                 | Create a board      | Yes  |
| GET    | `/boards`                 | List user's boards  | Yes  |
| GET    | `/boards/:id`             | Get a board         | Yes  |
| PATCH  | `/boards/:id`             | Update a board      | Yes  |
| DELETE | `/boards/:id`             | Delete a board      | Yes  |
| POST   | `/boards/:boardId/tasks`  | Create a task       | Yes  |
| GET    | `/boards/:boardId/tasks`  | List board's tasks  | Yes  |
| PUT    | `/tasks/:id`              | Update a task       | Yes  |
| DELETE | `/tasks/:id`              | Delete a task       | Yes  |

## Testing

```bash
cd backend
npm test
```

## License

MIT
