# Dockerfile Beginner Academy

## Description

Dockerfile Beginner Academy is a complete React single-page learning app that teaches Dockerfile instructions using simple language a beginner can understand. It includes lessons, examples, labs, quizzes, visual aids, a Dockerfile builder, progress tracking, badges, command help, and a final project.

Suggested repo name: `dockerfile-beginner-academy`

## Features

- React single-page app
- Mobile-responsive UI
- Complete CSS styling
- LocalStorage progress tracking
- Beginner and advanced mode toggle
- Lessons for `FROM`, `WORKDIR`, `COPY`, `ADD`, `RUN`, `CMD`, `ENTRYPOINT`, `EXPOSE`, `ENV`, `ARG`, `USER`, `VOLUME`, `HEALTHCHECK`, `LABEL`, and `.dockerignore`
- Interactive Dockerfile builder
- 20-question quiz
- Practice labs
- Common Docker errors and fixes
- Docker command helper
- Achievement badges
- Glossary
- Visual learning aids
- Final project: Containerize a simple website

## Tech Stack

- React
- Vite
- JavaScript
- CSS
- Browser LocalStorage

## How To Run Locally

From this project folder:

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal, usually:

```text
http://localhost:5173
```

## How To Build For Production

```bash
npm run build
```

The production files will be created in:

```text
dist/
```

Preview the production build:

```bash
npm run preview
```

## How To Run With Docker

Build the production container image:

```bash
docker build -t dockerfile-beginner-academy:1.0 .
```

Run the app in a Docker container:

```bash
docker run -d --name dockerfile-beginner-academy -p 8088:80 dockerfile-beginner-academy:1.0
```

Open:

```text
http://localhost:8088
```

Check the running container:

```bash
docker ps
docker logs dockerfile-beginner-academy
```

Stop and remove the container:

```bash
docker stop dockerfile-beginner-academy
docker rm dockerfile-beginner-academy
```

## Learning Objectives

By using this app, Samson Olajide will learn:

- What Dockerfiles are
- How Docker images are built
- What each common Dockerfile instruction means
- How to avoid beginner Docker mistakes
- How to containerize simple websites and apps
- How to troubleshoot common Docker errors
- How to think safely about ports, volumes, secrets, and image tags

## What I Learned

Use this section to record lessons after practice sessions:

- I learned that `FROM` chooses the base image.
- I learned that `COPY` moves files from my project into the image.
- I learned that `EXPOSE` documents a port but does not publish it by itself.
- I learned that volumes may contain important data and should not be deleted casually.

## Screenshots Placeholder

Add screenshots here after running the app:

```text
screenshots/home-page.png
screenshots/lesson-page.png
screenshots/builder-page.png
screenshots/quiz-page.png
```

## Live Demo Placeholder

Live demo URL:

```text
Coming soon
```

## Netlify Deployment

1. Push the project to a Git repository.
2. Log in to Netlify.
3. Choose "Add new site" and connect the repository.
4. Use these settings:

```text
Build command: npm run build
Publish directory: dist
```

5. Deploy the site.

## Vercel Deployment

1. Push the project to a Git repository.
2. Log in to Vercel.
3. Import the repository.
4. Vercel should detect Vite automatically.
5. Confirm these settings:

```text
Build command: npm run build
Output directory: dist
```

6. Deploy the site.

## Future Improvements

- Add drag-and-drop Dockerfile ordering practice.
- Add more final projects.
- Add Docker Compose lessons.
- Add Kubernetes follow-up lessons.
- Add downloadable certificates.
- Add screenshots from real Docker Desktop or WSL practice.
- Add audio explanations for younger learners.
