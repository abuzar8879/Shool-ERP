/**
 * Provider-agnostic AI Content Generation Service.
 *
 * CURRENT PHASE: Demo / Simulated Generation ONLY.
 * - Zero external API calls.
 * - Zero API keys in frontend code.
 * - Future OpenAI / Google Gemini requests MUST be proxied through our secure backend.
 */

export const AI_CONTENT_TYPES = [
  "Study Notes",
  "Chapter Summary",
  "Topic Explanation",
  "Questions and Answers",
  "Multiple Choice Questions (MCQs)",
  "True / False",
  "Fill in the Blanks",
  "Short Answer Questions",
  "Long Answer Questions",
  "Worksheet",
  "Practice Test",
  "Lesson Plan",
];

export const AI_QUESTION_TYPES = new Set([
  "Questions and Answers",
  "Multiple Choice Questions (MCQs)",
  "True / False",
  "Fill in the Blanks",
  "Short Answer Questions",
  "Long Answer Questions",
  "Worksheet",
  "Practice Test",
]);

export const AI_LANGUAGES = ["English", "Hindi", "Marathi"];
export const AI_DIFFICULTIES = ["Easy", "Medium", "Hard", "Mixed"];
export const AI_QUESTION_COUNTS = [5, 10, 15, 20, 25, 50];
export const AI_LENGTHS = ["Short", "Medium", "Detailed"];

const LANG_PREFIX = {
  English: { intro: "Overview", key: "Answer Key", obj: "Learning Objectives", ex: "Worked Example" },
  Hindi: { intro: "सारांश", key: "उत्तर कुंजी", obj: "शिक्षण उद्देश्य", ex: "हल किया गया उदाहरण" },
  Marathi: { intro: "आढावा", key: "उत्तरसूची", obj: "अध्ययन उद्दिष्टे", ex: "सोडवलेले उदाहरण" },
};

function buildSimulatedQuestions({ contentType, topicLabel, subjectName, difficulty, count, includeExplanations, includeWordProblems, seed }) {
  const qs = [];
  for (let i = 1; i <= count; i += 1) {
    const isWord = includeWordProblems && i % 3 === 0;
    const baseText = isWord
      ? `Real-life problem ${i}: A student practices ${topicLabel} (${subjectName}) for ${i + 2} minutes each day for 5 days. Explain and calculate the result.`
      : `[${difficulty}] Question ${i} (Demo v${seed}): Explain a key concept of ${topicLabel} in ${subjectName}.`;

    if (contentType === "Multiple Choice Questions (MCQs)" || (contentType === "Practice Test" && i % 2 === 1)) {
      qs.push({
        id: `demo-q-${seed}-${i}`,
        type: "Multiple Choice (Single Answer)",
        text: `${topicLabel}: Choose the best statement for concept #${i} (${difficulty}).`,
        options: [
          `Primary rule of ${topicLabel} (Option A)`,
          `Secondary property (Option B)`,
          `Common misconception (Option C)`,
          `Unrelated statement (Option D)`,
        ],
        correctAnswer: `Primary rule of ${topicLabel} (Option A)`,
        marks: 1,
        explanation: includeExplanations ? `Option A directly reflects the core rule taught in ${topicLabel}.` : "",
      });
    } else if (contentType === "True / False") {
      const truth = i % 2 === 0 ? "True" : "False";
      qs.push({
        id: `demo-q-${seed}-${i}`,
        type: "True / False",
        text: `${topicLabel} statement #${i}: Applying the standard rule always gives a consistent result in ${subjectName}.`,
        options: ["True", "False"],
        correctAnswer: truth,
        marks: 1,
        explanation: includeExplanations ? `Correct answer is ${truth} based on standard ${topicLabel} rules.` : "",
      });
    } else if (contentType === "Fill in the Blanks") {
      qs.push({
        id: `demo-q-${seed}-${i}`,
        type: "Fill in the Blanks",
        text: `The fundamental principle discussed in ${topicLabel} (#${i}) is called __________.`,
        options: [],
        correctAnswer: topicLabel,
        marks: 1,
        explanation: includeExplanations ? `Fill the blank with "${topicLabel}".` : "",
      });
    } else {
      qs.push({
        id: `demo-q-${seed}-${i}`,
        type: contentType === "Long Answer Questions" ? "Descriptive Answer" : "Short Answer",
        text: baseText,
        options: [],
        correctAnswer: `Sample model answer covering the core steps of ${topicLabel} (variation ${seed}).`,
        marks: contentType === "Long Answer Questions" ? 5 : 2,
        explanation: includeExplanations ? `Step-by-step rubric: define term, show formula/logic, conclude clearly.` : "",
      });
    }
  }
  return qs;
}

/**
 * Simulated asynchronous educational content generator.
 * Replace internals with a fetch("/api/ai/generate", ...) call once backend is ready.
 */
export async function generateEducationalContent({
  className,
  subjectName,
  chapterName,
  topicName = "",
  contentType,
  language = "English",
  difficulty = "Medium",
  questionCount = 10,
  contentLength = "Medium",
  includeAnswerKey = true,
  includeExplanations = true,
  includeExamples = true,
  includeObjectives = true,
  includeWordProblems = false,
  instructions = "",
  variationSeed = 1,
  signal = null,
}) {
  // Simulate realistic latency while supporting cancellation
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 900);
    if (signal) {
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new DOMException("Generation cancelled.", "AbortError"));
      }, { once: true });
    }
  });

  const lp = LANG_PREFIX[language] || LANG_PREFIX.English;
  const focus = topicName || chapterName || subjectName;
  const title = `${contentType}: ${focus} (${className})`;
  const isQuestionBased = AI_QUESTION_TYPES.has(contentType);

  const learningObjectives = includeObjectives
    ? [
        `Understand the core principles of ${focus} for ${className}.`,
        `Apply ${focus} concepts accurately in guided and independent practice.`,
        `Explain reasoning clearly using ${subjectName} terminology.`,
      ]
    : [];

  let questions = [];
  let htmlBody = "";

  if (isQuestionBased) {
    questions = buildSimulatedQuestions({
      contentType,
      topicLabel: focus,
      subjectName,
      difficulty,
      count: Math.max(1, Math.min(50, Number(questionCount) || 5)),
      includeExplanations,
      includeWordProblems,
      seed: variationSeed,
    });
  } else {
    const detailPara =
      contentLength === "Short"
        ? `Concise summary covering the essential definition and key takeaways of ${focus}.`
        : contentLength === "Detailed"
        ? `Comprehensive explanation of ${focus} for ${className} (${language}, ${difficulty} level). Breaks down every step carefully, highlights common errors, and reinforces conceptual clarity with structured practice notes.`
        : `Clear classroom-ready notes on ${focus} designed for ${className} students studying ${subjectName} (${language}, ${difficulty} level).`;

    htmlBody = `
      <h3>${lp.intro}: ${focus}</h3>
      <p>${detailPara}</p>
      ${includeObjectives ? `<h4>${lp.obj}</h4><ul>${learningObjectives.map((o) => `<li>${o}</li>`).join("")}</ul>` : ""}
      <h4>Key Points (Demo Variation ${variationSeed})</h4>
      <ul>
        <li>Define <strong>${focus}</strong> in simple age-appropriate words.</li>
        <li>Connect <strong>${chapterName || focus}</strong> to prior classroom concepts in ${subjectName}.</li>
        <li>Practice step-by-step verification and avoid common mistakes.</li>
      </ul>
      ${includeExamples ? `<h4>${lp.ex}</h4><p>Suppose we apply the core rule of <strong>${focus}</strong> to a sample ${subjectName} problem: identify the given values, apply the principle (e.g., <em>1/2 + 1/4 = 3/4</em>), and verify the final answer.</p>` : ""}
      ${instructions ? `<h4>Teacher Instructions Applied</h4><p><em>${instructions}</em></p>` : ""}
    `.trim();
  }

  return {
    title,
    generationMode: "Demo",
    providerNote: "Simulated Demo AI output — verify before publishing.",
    htmlBody,
    learningObjectives,
    questions,
    includeAnswerKey,
    totalMarks: questions.reduce((s, q) => s + (Number(q.marks) || 0), 0),
    createdAt: new Date().toISOString(),
  };
}
