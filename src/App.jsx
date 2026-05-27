import { useEffect, useMemo, useState } from "react";
import {
  achievements,
  commands,
  dockerfilePresets,
  errors,
  glossary,
  labs,
  lessons,
  quizQuestions
} from "./data";

const storageKey = "dockerfile-beginner-academy-progress";
const builderStorageKey = "dockerfile-beginner-academy-builder";

const defaultProgress = {
  completed: [],
  answers: {},
  quizDone: false,
  builderUsed: false,
  mode: "beginner"
};

function loadProgress() {
  try {
    return { ...defaultProgress, ...JSON.parse(localStorage.getItem(storageKey)) };
  } catch {
    return defaultProgress;
  }
}

function loadBuilder() {
  try {
    return { projectType: "apache", mode: "production", ...dockerfilePresets.apache, ...JSON.parse(localStorage.getItem(builderStorageKey)) };
  } catch {
    return { projectType: "apache", mode: "production", ...dockerfilePresets.apache };
  }
}

// Docker CMD works best as JSON array syntax, so this turns
// a friendly command like "npm start" into ["npm","start"].
function toDockerJsonCommand(command) {
  if (!command.trim()) return "";
  return JSON.stringify(command.split(" ").filter(Boolean));
}

// Multi-line text boxes let beginners write one item per line.
// This helper cleans those boxes before generating Dockerfile lines.
function linesFrom(text) {
  return text.split("\n").map((line) => line.trim()).filter(Boolean);
}

// Comments are optional because some learners want explanations,
// while advanced users may prefer a shorter Dockerfile.
function commentLine(enabled, text) {
  return enabled ? [`# ${text}`] : [];
}

// This is the main Dockerfile generator. It reads the form values,
// then creates either a normal Dockerfile or a multi-stage Dockerfile.
function generateDockerfile(builder) {
  const lines = [];
  const copyLines = linesFrom(builder.copy);
  const envLines = linesFrom(builder.env);
  const argLines = linesFrom(builder.args);
  const labelLines = linesFrom(builder.labels);
  const volumeLines = linesFrom(builder.volumes);
  const finalBase = builder.productionBase || builder.base;

  if (!builder.base) return "# Choose a base image first. Example: FROM node:20-alpine";

  if (builder.multiStage) {
    lines.push(...commentLine(builder.comments, "Stage 1: build the app"));
    lines.push(`FROM ${builder.base} AS build`);
    if (builder.workdir) lines.push(`WORKDIR ${builder.workdir}`);
    argLines.forEach((arg) => lines.push(`ARG ${arg}`));
    envLines.forEach((env) => lines.push(`ENV ${env}`));
    copyLines.forEach((copy) => lines.push(copy.startsWith("COPY ") ? copy : `COPY ${copy}`));
    if (builder.install) lines.push(...commentLine(builder.comments, "Install dependencies"), `RUN ${builder.install}`);
    if (builder.build) lines.push(...commentLine(builder.comments, "Build production files"), `RUN ${builder.build}`);
    lines.push("");
    lines.push(...commentLine(builder.comments, "Stage 2: run the app with a smaller image"));
    lines.push(`FROM ${finalBase} AS production`);
    if (builder.workdir && !finalBase.includes("nginx")) lines.push(`WORKDIR ${builder.workdir}`);
    labelLines.forEach((label) => lines.push(`LABEL ${label}`));
    if (builder.projectType === "react") {
      lines.push("COPY --from=build /app/dist /usr/share/nginx/html");
    } else if (builder.projectType === "java") {
      lines.push("COPY --from=build /app/target/*.jar /app/app.jar");
    } else if (builder.projectType === "go") {
      lines.push("COPY --from=build /app/server /app/server");
    } else {
      lines.push(`COPY --from=build ${builder.workdir || "/app"} ${builder.workdir || "/app"}`);
    }
  } else {
    lines.push(...commentLine(builder.comments, "Start from a base image"));
    lines.push(`FROM ${builder.base}`);
    if (builder.workdir) lines.push(`WORKDIR ${builder.workdir}`);
    argLines.forEach((arg) => lines.push(`ARG ${arg}`));
    envLines.forEach((env) => lines.push(`ENV ${env}`));
    labelLines.forEach((label) => lines.push(`LABEL ${label}`));
    copyLines.forEach((copy) => lines.push(copy.startsWith("COPY ") ? copy : `COPY ${copy}`));
    if (builder.install) lines.push(...commentLine(builder.comments, "Install dependencies"), `RUN ${builder.install}`);
    if (builder.build) lines.push(...commentLine(builder.comments, "Run build command"), `RUN ${builder.build}`);
  }

  if (builder.user) lines.push(`USER ${builder.user}`);
  volumeLines.forEach((volume) => lines.push(`VOLUME ${volume.startsWith("[") ? volume : JSON.stringify([volume])}`));
  if (builder.expose) lines.push(`EXPOSE ${builder.expose}`);
  if (builder.healthcheck) lines.push(`HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD ${builder.healthcheck}`);
  if (builder.start) lines.push(...commentLine(builder.comments, "Default command when the container starts"), `CMD ${toDockerJsonCommand(builder.start)}`);

  return lines.join("\n");
}

// Beginner-friendly guardrails. These warnings do not block learning;
// they help Samson Olajide notice common Docker mistakes early.
function getBuilderWarnings(builder) {
  const warnings = [];
  const lowerEnv = builder.env.toLowerCase();
  const copyLines = linesFrom(builder.copy);

  if (!builder.base.trim()) warnings.push("Choose a base image. Every Dockerfile needs a FROM line.");
  if (!builder.start.trim()) warnings.push("Add a start command so Docker knows what to run when the container starts.");
  if (builder.expose && builder.appPort && builder.expose !== builder.appPort) {
    warnings.push(`${builder.name} usually uses port ${builder.appPort}, but you exposed ${builder.expose}. That may be okay, but double-check it.`);
  }
  if (/(password|secret|token|api_key|apikey|private)/i.test(lowerEnv)) {
    warnings.push("Your environment variables look like they may contain a secret. Do not bake passwords, tokens, or API keys into images.");
  }
  if (copyLines.some((line) => line === "." || line === "./" || line === ". ." || line.endsWith(" /"))) {
    warnings.push("Your COPY path may copy too much. Use .dockerignore and copy only what the app needs.");
  }
  if (builder.multiStage && !builder.productionBase.trim()) {
    warnings.push("Multi-stage builds need a smaller final production image, like nginx:alpine, alpine, or a JRE image.");
  }
  if (builder.volumes && builder.mode === "production") {
    warnings.push("Volumes may contain important data. Plan backup and rollback before deleting them.");
  }

  return warnings;
}

function CodeBlock({ children }) {
  return <pre className="code"><code>{children}</code></pre>;
}

function App() {
  const [progress, setProgress] = useState(loadProgress);
  const [activeLesson, setActiveLesson] = useState(lessons[0].id);
  const [activeTab, setActiveTab] = useState("lessons");
  const [builder, setBuilder] = useState(loadBuilder);
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    localStorage.setItem(builderStorageKey, JSON.stringify(builder));
  }, [builder]);

  const completedCount = progress.completed.length;
  const active = lessons.find((lesson) => lesson.id === activeLesson);
  const percent = Math.round((completedCount / lessons.length) * 100);

  const earnedBadges = useMemo(() => {
    return achievements.filter((badge) => {
      if (badge.id === "first") return completedCount >= 1;
      if (badge.id === "five") return completedCount >= 5;
      if (badge.id === "ten") return completedCount >= 10;
      if (badge.id === "all") return completedCount === lessons.length;
      if (badge.id === "quiz") return progress.quizDone;
      if (badge.id === "builder") return progress.builderUsed;
      return false;
    });
  }, [completedCount, progress.quizDone, progress.builderUsed]);

  const dockerfile = generateDockerfile(builder);
  const sampleDockerfile = generateDockerfile({ ...dockerfilePresets[builder.projectType], projectType: builder.projectType, mode: builder.mode });
  const builderWarnings = getBuilderWarnings(builder);

  function markComplete(id) {
    setProgress((current) => ({
      ...current,
      completed: current.completed.includes(id) ? current.completed : [...current.completed, id]
    }));
  }

  function answerQuiz(id, value) {
    const answers = { ...progress.answers, [id]: value };
    const done = quizQuestions.every((question) => answers[question.id]);
    setProgress((current) => ({ ...current, answers, quizDone: done }));
  }

  function updateBuilder(field, value) {
    setBuilder((current) => ({ ...current, [field]: value }));
    setProgress((current) => ({ ...current, builderUsed: true }));
  }

  function selectProjectType(projectType) {
    setBuilder({ projectType, mode: builder.mode, ...dockerfilePresets[projectType] });
    setProgress((current) => ({ ...current, builderUsed: true }));
  }

  function resetBuilder() {
    setBuilder({ projectType: "custom", mode: "development", ...dockerfilePresets.custom });
    setCopyStatus("");
  }

  async function copyDockerfile() {
    await navigator.clipboard.writeText(dockerfile);
    setCopyStatus("Copied Dockerfile to clipboard");
    setTimeout(() => setCopyStatus(""), 2200);
  }

  function setMode(mode) {
    setProgress((current) => ({ ...current, mode }));
  }

  const score = quizQuestions.filter((question) => progress.answers[question.id] === question.answer).length;

  return (
    <div className="app-shell">
      <header className="hero">
        <nav className="topbar">
          <div className="brand">
            <span className="logo-mark">D</span>
            <div>
              <strong>Dockerfile Beginner Academy</strong>
              <small>Learn containers one friendly step at a time</small>
            </div>
          </div>
          <div className="mode-toggle" aria-label="Learning mode">
            <button className={progress.mode === "beginner" ? "active" : ""} onClick={() => setMode("beginner")}>Beginner</button>
            <button className={progress.mode === "advanced" ? "active" : ""} onClick={() => setMode("advanced")}>Advanced</button>
          </div>
        </nav>

        <section className="hero-grid">
          <div>
            <p className="eyebrow">Zero technical knowledge welcome</p>
            <h1>Build Dockerfiles by understanding every instruction.</h1>
            <p className="hero-copy">
              This single-page app teaches Dockerfile instructions with simple words, real-life analogies,
              mini quizzes, labs, badges, and a final website containerization project.
            </p>
            <div className="hero-actions">
              <button onClick={() => setActiveTab("lessons")}>Start Lessons</button>
              <button className="secondary" onClick={() => setActiveTab("builder")}>Open Builder</button>
            </div>
          </div>
          <div className="visual-card">
            <div className="stack-visual">
              <span>FROM</span>
              <span>WORKDIR</span>
              <span>COPY</span>
              <span>RUN</span>
              <span>CMD</span>
            </div>
            <div className="progress-ring">
              <strong>{percent}%</strong>
              <small>{completedCount}/{lessons.length} lessons</small>
            </div>
          </div>
        </section>
      </header>

      <main>
        <section className="dashboard">
          <div>
            <h2>Progress</h2>
            <div className="bar"><span style={{ width: `${percent}%` }} /></div>
          </div>
          <div>
            <h2>Badges</h2>
            <div className="badges">
              {achievements.map((badge) => (
                <span key={badge.id} className={earnedBadges.some((earned) => earned.id === badge.id) ? "badge earned" : "badge"}>
                  {badge.name}
                </span>
              ))}
            </div>
          </div>
        </section>

        <div className="tabs">
          {["lessons", "builder", "quiz", "labs", "errors", "commands", "glossary", "final"].map((tab) => (
            <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "lessons" && (
          <section className="lesson-layout">
            <aside className="lesson-list">
              {lessons.map((lesson) => (
                <button key={lesson.id} className={activeLesson === lesson.id ? "active" : ""} onClick={() => setActiveLesson(lesson.id)}>
                  <span>{lesson.instruction}</span>
                  {progress.completed.includes(lesson.id) && <strong>Done</strong>}
                </button>
              ))}
            </aside>
            <article className="panel lesson-card">
              <p className="eyebrow">Instruction</p>
              <h2>{active.instruction}</h2>
              <p className="big">{progress.mode === "advanced" ? active.advanced : active.simple}</p>
              <div className="two-col">
                <div>
                  <h3>Real-life analogy</h3>
                  <p>{active.analogy}</p>
                </div>
                <div>
                  <h3>Common beginner mistake</h3>
                  <p>{active.mistake}</p>
                </div>
              </div>
              <h3>Dockerfile example</h3>
              <CodeBlock>{active.example}</CodeBlock>
              <h3>Breakdown</h3>
              <ul>{active.breakdown.map((item) => <li key={item}>{item}</li>)}</ul>
              <h3>Mini quiz</h3>
              <p>{active.quiz.question}</p>
              <div className="choice-row">
                {active.quiz.options.map((option) => (
                  <button key={option} onClick={() => option === active.quiz.answer && markComplete(active.id)}>
                    {option}
                  </button>
                ))}
              </div>
              <h3>Practice task</h3>
              <p>{active.task}</p>
              <button className="complete" onClick={() => markComplete(active.id)}>Mark as complete</button>
            </article>
          </section>
        )}

        {activeTab === "builder" && (
          <section className="builder-studio">
            <div className="panel builder-intro">
              <div>
                <p className="eyebrow">Interactive Builder</p>
                <h2>Build a complete Dockerfile with friendly defaults.</h2>
                <p>
                  Pick a project type, edit the fields, and the Dockerfile updates live. Your inputs are saved in
                  this browser, so refreshing the page will not erase your work.
                </p>
              </div>
              <div className="builder-actions">
                <button className="complete" onClick={copyDockerfile}>Copy Dockerfile</button>
                <button className="secondary-action" onClick={resetBuilder}>Reset Builder</button>
                {copyStatus && <small className="right">{copyStatus}</small>}
              </div>
            </div>

            <section className="builder-grid">
              <form className="panel builder-form">
                <label>
                  Project type
                  <span>Choose the kind of app you want to containerize. This fills in smart starter values.</span>
                  <select value={builder.projectType} onChange={(event) => selectProjectType(event.target.value)}>
                    {Object.entries(dockerfilePresets).map(([key, preset]) => (
                      <option key={key} value={key}>{preset.name}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Development or production mode
                  <span>Development is for learning and testing. Production is for a smaller, cleaner final image.</span>
                  <select value={builder.mode} onChange={(event) => updateBuilder("mode", event.target.value)}>
                    <option value="development">Development</option>
                    <option value="production">Production</option>
                  </select>
                </label>

                <div className="toggle-row">
                  <label>
                    <input
                      type="checkbox"
                      checked={builder.multiStage}
                      onChange={(event) => updateBuilder("multiStage", event.target.checked)}
                    />
                    Multi-stage build
                    <span>Build in one image, then copy only the final app into a smaller image.</span>
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={builder.comments}
                      onChange={(event) => updateBuilder("comments", event.target.checked)}
                    />
                    Add comments
                    <span>Comments explain each Dockerfile section for beginners.</span>
                  </label>
                </div>

                {[
                  ["base", "Base image", "The starting image. Example: node:20-alpine or httpd:2.4."],
                  ["productionBase", "Production image", "Used as the final image in a multi-stage build."],
                  ["workdir", "Working directory", "The folder inside the image where commands run."],
                  ["copy", "Copy files", "Files to copy into the image. One COPY line per row is okay."],
                  ["install", "Install dependencies", "Command for installing app packages, like npm ci or pip install."],
                  ["build", "Build command", "Command that creates production files, like npm run build."],
                  ["env", "Environment variables", "Safe app settings, one KEY=value per line. Do not put secrets here."],
                  ["args", "Build arguments", "Build-time values, one NAME=value per line."],
                  ["expose", "Exposed port", "The port the app listens on inside the container."],
                  ["start", "Start command", "The command that runs when the container starts."],
                  ["user", "User selection", "Optional safer user, such as appuser or nginx."],
                  ["volumes", "Volumes", "Optional data folders, one path per line, like /data."],
                  ["labels", "Labels", "Metadata, one key=value per line."],
                  ["healthcheck", "Healthcheck", "Command Docker runs to check if the app is healthy."],
                  ["dockerignore", "Docker ignore tips", "Files that should stay out of the build context."]
                ].map(([field, title, help]) => (
                  <label key={field}>
                    {title}
                    <span>{help}</span>
                    {["copy", "env", "args", "volumes", "labels", "dockerignore"].includes(field) ? (
                      <textarea value={builder[field]} onChange={(event) => updateBuilder(field, event.target.value)} rows={field === "dockerignore" ? 5 : 3} />
                    ) : (
                      <input value={builder[field]} onChange={(event) => updateBuilder(field, event.target.value)} />
                    )}
                  </label>
                ))}
              </form>

              <aside className="builder-output">
                <div className="panel">
                  <h2>Generated Dockerfile</h2>
                  {builderWarnings.length > 0 && (
                    <div className="warnings">
                      <h3>Helpful warnings</h3>
                      {builderWarnings.map((warning) => <p key={warning}>{warning}</p>)}
                    </div>
                  )}
                  <CodeBlock>{dockerfile}</CodeBlock>
                </div>

                <div className="panel">
                  <h2>Sample Dockerfile Preview</h2>
                  <p>This shows a complete starter Dockerfile for the selected project type.</p>
                  <CodeBlock>{sampleDockerfile}</CodeBlock>
                </div>

                <div className="panel dockerignore-preview">
                  <h2>.dockerignore Preview</h2>
                  <p>These files should usually stay out of the Docker build context.</p>
                  <CodeBlock>{builder.dockerignore || ".git/\n.env\n*.log"}</CodeBlock>
                </div>
              </aside>
            </section>
          </section>
        )}

        {activeTab === "quiz" && (
          <section className="panel">
            <h2>20-Question Dockerfile Quiz</h2>
            <p className="score">Score: {score}/{quizQuestions.length}</p>
            <div className="quiz-grid">
              {quizQuestions.map((question) => (
                <div className="quiz-card" key={question.id}>
                  <h3>{question.id}. {question.question}</h3>
                  {question.options.map((option) => (
                    <button
                      key={option}
                      className={progress.answers[question.id] === option ? "selected" : ""}
                      onClick={() => answerQuiz(question.id, option)}
                    >
                      {option}
                    </button>
                  ))}
                  {progress.answers[question.id] && (
                    <small className={progress.answers[question.id] === question.answer ? "right" : "wrong"}>
                      {progress.answers[question.id] === question.answer ? "Correct" : `Answer: ${question.answer}`}
                    </small>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === "labs" && (
          <section className="card-grid">
            {labs.map((lab) => (
              <article className="panel lab-card" key={lab.title}>
                <h2>{lab.title}</h2>
                <p><strong>Goal:</strong> {lab.goal}</p>
                <h3>Folder structure</h3>
                <CodeBlock>{lab.structure.join("\n")}</CodeBlock>
                <h3>Dockerfile</h3>
                <CodeBlock>{lab.dockerfile}</CodeBlock>
                <h3>Build command</h3>
                <CodeBlock>{lab.build}</CodeBlock>
                <h3>Run command</h3>
                <CodeBlock>{lab.run}</CodeBlock>
                <p><strong>Expected result:</strong> {lab.result}</p>
                <ul>{lab.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
              </article>
            ))}
          </section>
        )}

        {activeTab === "errors" && (
          <section className="card-grid">
            {errors.map(([title, cause, fix]) => (
              <article className="panel" key={title}>
                <h2>{title}</h2>
                <p><strong>Root cause:</strong> {cause}</p>
                <p><strong>Fix:</strong> {fix}</p>
              </article>
            ))}
          </section>
        )}

        {activeTab === "commands" && (
          <section className="panel">
            <h2>Docker Command Helper</h2>
            <div className="command-list">
              {commands.map(([name, command]) => (
                <div key={name}>
                  <span>{name}</span>
                  <code>{command}</code>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === "glossary" && (
          <section className="glossary">
            {glossary.map(([term, meaning]) => (
              <article className="panel" key={term}>
                <h2>{term}</h2>
                <p>{meaning}</p>
              </article>
            ))}
          </section>
        )}

        {activeTab === "final" && (
          <section className="panel final-project">
            <h2>Final Project: Containerize a Simple Website</h2>
            <p>Goal: create an HTML page, put it into Apache httpd, build an image, run it, and open it in your browser.</p>
            <CodeBlock>{`final-website/
  index.html
  Dockerfile
  .dockerignore`}</CodeBlock>
            <CodeBlock>{`FROM httpd:2.4
COPY index.html /usr/local/apache2/htdocs/
EXPOSE 80`}</CodeBlock>
            <CodeBlock>{`docker build -t final-website:1.0 .
docker run --name final-website -p 8080:80 final-website:1.0`}</CodeBlock>
            <p>Expected result: open http://localhost:8080 and see your website running from a container.</p>
            <div className="checklist">
              {["I wrote index.html", "I wrote Dockerfile", "I built the image", "I ran the container", "I captured a screenshot"].map((item) => (
                <label key={item}><input type="checkbox" /> {item}</label>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
