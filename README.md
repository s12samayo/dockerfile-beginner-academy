# Dockerfile Beginner Academy

Dockerfile Beginner Academy is a React learning app for practicing Dockerfile fundamentals. It explains common Dockerfile instructions in beginner-friendly language and includes interactive lessons, quizzes, labs, a Dockerfile builder, progress tracking, and troubleshooting guidance.

## Features

- Beginner-friendly lessons for common Dockerfile instructions
- Beginner and advanced learning modes
- Interactive Dockerfile builder
- Practice labs and a 20-question quiz
- Progress tracking with browser LocalStorage
- Achievement badges and glossary
- Common Docker errors with suggested fixes
- Docker command helper
- Final project for containerizing a simple website
- Responsive single-page interface

## Tech Stack

- React
- Vite
- JavaScript
- CSS
- Docker
- Nginx

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL shown in the terminal. Vite commonly uses:

```text
http://localhost:5173
```

## Production Build

Create a production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

The generated production files are written to `dist/`.

## Run With Docker

Build the Docker image:

```bash
docker build -t dockerfile-beginner-academy:1.0 .
```

Run the container:

```bash
docker run -d --name dockerfile-beginner-academy -p 8088:80 dockerfile-beginner-academy:1.0
```

Open the app:

```text
http://localhost:8088
```

Useful container commands:

```bash
docker ps
docker logs dockerfile-beginner-academy
docker stop dockerfile-beginner-academy
docker rm dockerfile-beginner-academy
```

## Learning Scope

The app covers practical Dockerfile topics such as:

- Choosing a base image with `FROM`
- Setting a working directory with `WORKDIR`
- Copying files with `COPY` and `ADD`
- Running build steps with `RUN`
- Defining startup commands with `CMD` and `ENTRYPOINT`
- Documenting ports with `EXPOSE`
- Using configuration values with `ENV` and `ARG`
- Running containers with safer users using `USER`
- Understanding `VOLUME`, `HEALTHCHECK`, `LABEL`, and `.dockerignore`
- Avoiding common beginner mistakes with image tags, ports, secrets, and build context

## Deployment

### Netlify

Use these settings when deploying to Netlify:

```text
Build command: npm run build
Publish directory: dist
```

### Vercel

Vercel should detect the Vite project automatically. Confirm these settings if needed:

```text
Build command: npm run build
Output directory: dist
```

## Repository

GitHub: https://github.com/s12samayo/dockerfile-beginner-academy
