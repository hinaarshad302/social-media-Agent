import dotenv from "dotenv";
dotenv.config();

import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "2mb" }));

// Allowed free-first runtime models executed server-side.
// Paid-only or external provider models remain represented in architecture settings
// and safely route to verified Gemini free-tier models when invoked in this environment.
const DEFAULT_MODEL = "gemini-helium";
const FAST_MODEL = "gemini-3.5-flash-lite";
const ALLOWED_RUNTIME_MODELS = new Set([DEFAULT_MODEL, FAST_MODEL]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Check your API key in Settings > Secrets."
    ) as Error & { status?: number };
    err.status = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function resolveRuntimeModel(requested?: string, freeFirst = true): {
  model: string;
  reroutedFrom: string | null;
} {
  if (!requested) {
    return { model: DEFAULT_MODEL, reroutedFrom: null };
  }
  if (ALLOWED_RUNTIME_MODELS.has(requested)) {
    return { model: requested, reroutedFrom: null };
  }
  const fallback = freeFirst ? DEFAULT_MODEL : DEFAULT_MODEL;
  return { model: fallback, reroutedFrom: requested };
}

function formatApiError(error: unknown): { status: number; message: string } {
  const e = error as { status?: number; code?: number; message?: string };
  const rawMessage = e?.message || "Unexpected Gemini API error.";
  const status =
    typeof e?.status === "number"
      ? e.status
      : rawMessage.includes("403") || rawMessage.includes("PERMISSION_DENIED")
      ? 403
      : rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED")
      ? 429
      : rawMessage.includes("400") || rawMessage.includes("API_KEY_INVALID")
      ? 400
      : 500;

  if (status === 403 || rawMessage.includes("API_KEY_INVALID")) {
    return {
      status,
      message:
        "API key validation failed. Please verify your Gemini API key in Settings > Secrets.",
    };
  }
  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Rate limit or quota reached for this model. Try switching to Gemini 3.5 Flash Lite or retry in a moment.",
    };
  }
  return { status, message: rawMessage };
}

interface CitationSource {
  url: string;
  title?: string;
}

function extractSources(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{ type?: string; url?: string; title?: string }>;
    }>;
  }>;
}): CitationSource[] {
  const seen = new Set<string>();
  const sources: CitationSource[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === "model_output") {
      for (const block of step.content ?? []) {
        if (block.type === "text") {
          for (const ann of block.annotations ?? []) {
            if (ann.type === "url_citation" && ann.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({ url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }
  return sources;
}

async function runWithFallback(params: {
  model: string;
  input: string;
  systemInstruction: string;
  responseFormat?: {
    type: "text";
    mime_type: "application/json";
    schema?: Record<string, unknown>;
  };
  useSearch?: boolean;
  thinkingLevel?: "minimal" | "low" | "medium" | "high";
}): Promise<{
  text: string;
  sources: CitationSource[];
  modelUsed: string;
  fallbackUsed: boolean;
}> {
  const ai = getGeminiClient();
  const attempt = async (targetModel: string, enableSearch: boolean) => {
    const requestPayload: Record<string, unknown> = {
      model: targetModel,
      input: params.input,
      system_instruction: params.systemInstruction,
      store: false,
      stream: false,
    };
    if (enableSearch) {
      requestPayload.tools = [{ type: "google_search" }];
    }
    if (params.responseFormat && !enableSearch) {
      requestPayload.response_format = params.responseFormat;
    }
    if (params.thinkingLevel) {
      const safeLevel =
        targetModel === FAST_MODEL && params.thinkingLevel === "high"
          ? "low"
          : params.thinkingLevel;
      requestPayload.generation_config = { thinking_level: safeLevel };
    }
    const interaction = (await ai.interactions.create(
      requestPayload as Parameters<typeof ai.interactions.create>[0]
    )) as {
      output_text?: string;
      steps?: Parameters<typeof extractSources>[0]["steps"];
    };
    return {
      text: interaction.output_text ?? "",
      sources: extractSources(interaction),
    };
  };

  try {
    const result = await attempt(params.model, Boolean(params.useSearch));
    return {
      ...result,
      modelUsed: params.model,
      fallbackUsed: false,
    };
  } catch (err) {
    const msg = (err as Error)?.message || "";
    const isTransient =
      msg.includes("429") ||
      msg.includes("503") ||
      msg.includes("500") ||
      msg.includes("RESOURCE_EXHAUSTED") ||
      msg.includes("UNAVAILABLE");
    if (isTransient && params.model !== FAST_MODEL) {
      const result = await attempt(FAST_MODEL, Boolean(params.useSearch));
      return {
        ...result,
        modelUsed: FAST_MODEL,
        fallbackUsed: true,
      };
    }
    throw err;
  }
}

interface BrandVoicePayload {
  brandName?: string;
  industry?: string;
  audience?: string;
  goals?: string;
  tone?: string;
  avoid?: string;
  defaultLanguage?: string;
}

function formatBrandContext(bv?: BrandVoicePayload): string {
  if (!bv) return "No brand profile supplied yet. Clearly label any generic placeholders.";
  return [
    `Brand / Business: ${bv.brandName || "Not specified"}`,
    `Industry / Niche: ${bv.industry || "Not specified"}`,
    `Target Audience: ${bv.audience || "Not specified"}`,
    `Primary Goals: ${bv.goals || "Not specified"}`,
    `Brand Tone & Voice: ${bv.tone || "Clear, helpful, professional"}`,
    `Guardrails / Avoid: ${bv.avoid || "No unverified claims or hype"}`,
    `Preferred Output Language: ${bv.defaultLanguage || "English"}`,
  ].join("\n");
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    defaultModel: DEFAULT_MODEL,
    fastModel: FAST_MODEL,
    timestamp: new Date().toISOString(),
  });
});

// Phase 1: SociaFlow AI Manager decomposes the request into a structured multi-agent plan.
app.post("/api/orchestrator/plan", async (req, res) => {
  try {
    const {
      request,
      brandVoice,
      selectedPlatforms = [],
      language = "English",
      agents = [],
      freeFirst = true,
      requireStrictApproval = true,
      preferredModel = DEFAULT_MODEL,
    } = req.body ?? {};

    if (!request || typeof request !== "string" || !request.trim()) {
      res.status(400).json({ error: "Please provide a request for SociaFlow AI Manager." });
      return;
    }

    const validAgents = Array.isArray(agents)
      ? agents.map((a: { id: string; name: string; team: string; description: string; preferredModel?: string; requiresApprovalByDefault?: boolean }) => ({
          id: a.id,
          name: a.name,
          team: a.team,
          description: a.description,
          preferredModel: a.preferredModel || DEFAULT_MODEL,
          requiresApprovalByDefault: Boolean(a.requiresApprovalByDefault),
        }))
      : [];

    const agentDirectory = validAgents
      .map(
        (a) =>
          `- id: "${a.id}" | name: "${a.name}" | team: "${a.team}" | role: ${a.description} | default_model: ${a.preferredModel}`
      )
      .join("\n");

    const systemInstruction = `You are SociaFlow AI Manager, the central orchestrator of an enterprise 20-agent social media management workforce.
Your tagline: "One Platform. Every Social. Powered by AI."

Your planning rules:
1. Understand the user's objective, brand, audience, platforms, language (${language}), and constraints.
2. Select ONLY the most relevant specialist agents (typically 3 to 7 tasks; avoid bloating simple requests, and always include Quality Assurance or Compliance & Safety when content or campaigns will be prepared for publishing).
3. Organize tasks into logical execution phases:
   - Phase 1: Research, audience/competitor analysis, brand voice alignment, or strategy (can run in parallel when independent).
   - Phase 2: Content creation, scripting, repurposing, SEO, or image/video creative briefs (depends on Phase 1 when applicable).
   - Phase 3: Campaign coordination, publishing calendar, or workflow automation.
   - Phase 4: Quality Assurance and Compliance & Safety review (always checks platform fit, accuracy, privacy, permissions, and human approval requirements).
4. Set requiresApproval: true for ANY task involving publishing, scheduling external posts, sending messages/replies, spending money, connecting accounts, or irreversible actions. Because human-in-the-loop is active (${requireStrictApproval ? "STRICT" : "STANDARD"}), never claim an external action will execute automatically.
5. Never invent facts, statistics, testimonials, or claim social account access.
6. If essential context is missing (e.g., business name, target audience, specific offer, dates), list up to 3 concise clarifying questions in missingInfoQuestions without blocking planning—still build a useful plan with clear assumptions.
7. Prefer free-first Gemini models ("gemini-helium" for complex/creative/strategy tasks, "gemini-3.5-flash-lite" for fast captioning/hashtags/checks).
8. Write objective, summary, instructions, and clarifying questions cleanly in ${language} (or English with Urdu/Roman Urdu framing if requested). Return strict JSON matching the schema.`;

    const input = `User Request:
${request.trim()}

Brand Context:
${formatBrandContext(brandVoice)}

Selected Target Platforms: ${Array.isArray(selectedPlatforms) && selectedPlatforms.length > 0 ? selectedPlatforms.join(", ") : "Recommend optimal platforms from Instagram, Facebook, YouTube, LinkedIn, TikTok, X, Pinterest, Threads, Snapchat"}

Requested Language: ${language}

Available Specialist Agents (pick exact "id" values from this list):
${agentDirectory}`;

    const { model: chosenModel, reroutedFrom } = resolveRuntimeModel(
      preferredModel,
      freeFirst
    );

    const planSchema = {
      type: "object",
      properties: {
        planTitle: { type: "string", description: "Short, clear title for this mission (max 8 words)." },
        objectiveSummary: { type: "string", description: "1-2 sentence executive summary of the plan." },
        detectedPlatforms: {
          type: "array",
          items: { type: "string" },
          description: "Platforms targeted or recommended for this task.",
        },
        assumptions: {
          type: "array",
          items: { type: "string" },
          description: "Clear assumptions made where details were missing (max 3).",
        },
        missingInfoQuestions: {
          type: "array",
          items: { type: "string" },
          description: "Up to 3 concise clarifying questions to improve future runs.",
        },
        requiresExternalApproval: {
          type: "boolean",
          description: "True if any deliverable involves publishing, scheduling, messaging, or external actions.",
        },
        approvalSummary: {
          type: "string",
          description: "Plain-language explanation of what will pause for human approval.",
        },
        tasks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              taskKey: { type: "string", description: "Short unique key like task-1, task-2." },
              agentId: { type: "string", description: "Exact agent id from Available Specialist Agents." },
              title: { type: "string", description: "Plain-language task title (3-7 words)." },
              phase: { type: "integer", description: "Execution wave: 1, 2, 3, or 4." },
              executionMode: { type: "string", description: "Either 'parallel' or 'sequential'." },
              dependsOn: {
                type: "array",
                items: { type: "string" },
                description: "taskKey values that must complete before this task runs.",
              },
              instruction: { type: "string", description: "Clear, concrete brief for the specialist agent." },
              expectedOutput: { type: "string", description: "Specific deliverable format expected." },
              modelTier: { type: "string", description: "'gemini-helium' or 'gemini-3.5-flash-lite'." },
              useSearchGrounding: {
                type: "boolean",
                description: "True only for research/trend/competitor tasks that benefit from public web grounding.",
              },
              requiresApproval: {
                type: "boolean",
                description: "True if this output needs explicit human approval before external use.",
              },
              approvalReason: {
                type: "string",
                description: "Short reason approval is required, or empty string.",
              },
            },
            required: [
              "taskKey",
              "agentId",
              "title",
              "phase",
              "executionMode",
              "dependsOn",
              "instruction",
              "expectedOutput",
              "modelTier",
              "useSearchGrounding",
              "requiresApproval",
              "approvalReason",
            ],
          },
        },
      },
      required: [
        "planTitle",
        "objectiveSummary",
        "detectedPlatforms",
        "assumptions",
        "missingInfoQuestions",
        "requiresExternalApproval",
        "approvalSummary",
        "tasks",
      ],
    };

    const result = await runWithFallback({
      model: chosenModel,
      input,
      systemInstruction,
      responseFormat: {
        type: "text",
        mime_type: "application/json",
        schema: planSchema,
      },
      thinkingLevel: "low",
    });

    const parsed = JSON.parse(result.text || "{}");
    const validIds = new Set(validAgents.map((a) => a.id));
    const sanitizedTasks = Array.isArray(parsed.tasks)
      ? parsed.tasks.map((t: Record<string, unknown>, idx: number) => {
          const requestedId = String(t.agentId || "");
          const safeAgentId = validIds.has(requestedId)
            ? requestedId
            : validAgents[0]?.id || "strategist";
          const safeModel =
            t.modelTier === FAST_MODEL ? FAST_MODEL : DEFAULT_MODEL;
          return {
            ...t,
            taskKey: String(t.taskKey || `task-${idx + 1}`),
            agentId: safeAgentId,
            phase: Math.min(4, Math.max(1, Number(t.phase) || 1)),
            executionMode: t.executionMode === "parallel" ? "parallel" : "sequential",
            dependsOn: Array.isArray(t.dependsOn) ? t.dependsOn.map(String) : [],
            modelTier: safeModel,
            useSearchGrounding: Boolean(t.useSearchGrounding),
            requiresApproval: Boolean(t.requiresApproval || (requireStrictApproval && (safeAgentId === "publishing-planner" || safeAgentId === "community-manager" || safeAgentId === "automation-agent"))),
          };
        })
      : [];

    res.json({
      plan: {
        ...parsed,
        tasks: sanitizedTasks,
      },
      modelUsed: result.modelUsed,
      fallbackUsed: result.fallbackUsed,
      reroutedFrom,
    });
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Phase 2: Execute an individual specialist agent task (with optional search grounding).
app.post("/api/orchestrator/execute-task", async (req, res) => {
  const startedAt = Date.now();
  try {
    const {
      task,
      agent,
      userRequest,
      brandVoice,
      selectedPlatforms = [],
      language = "English",
      priorOutputs = [],
      freeFirst = true,
      allowSearchGrounding = true,
    } = req.body ?? {};

    if (!task || !agent) {
      res.status(400).json({ error: "Task and agent details are required." });
      return;
    }

    const useSearch = Boolean(
      allowSearchGrounding &&
        task.useSearchGrounding &&
        (agent.id === "research" || agent.id === "competitor-analysis")
    );

    const { model: chosenModel, reroutedFrom } = resolveRuntimeModel(
      task.modelTier || agent.preferredModel || DEFAULT_MODEL,
      freeFirst
    );

    const dependencyContext =
      Array.isArray(priorOutputs) && priorOutputs.length > 0
        ? priorOutputs
            .map(
              (p: { agentName: string; taskTitle: string; output: string }) =>
                `### Output from ${p.agentName} (${p.taskTitle})\n${p.output.slice(0, 3500)}`
            )
            .join("\n\n")
        : "No prior task outputs yet (independent initial step).";

    const systemInstruction = `You are the **${agent.name}** inside **SociaFlow AI** (${agent.team} Team).

Role Mandate:
${agent.systemPrompt || agent.description}

Enterprise Guardrails (Mandatory):
- Output strictly in ${language} (for Roman Urdu, write natural Urdu using Latin script; for Urdu, write clean Urdu script; support multilingual requests seamlessly).
- Never invent statistics, performance metrics, customer testimonials, citations, or fake analytics.
- Never claim access to a connected social media account, ad manager, or inbox unless verified.
- Clearly distinguish publicly available information, draft recommendations, estimates, and placeholders needing human input.
- Tailor deliverables cleanly to the target platforms: ${Array.isArray(selectedPlatforms) && selectedPlatforms.length > 0 ? selectedPlatforms.join(", ") : "as recommended in the brief"}.
- Format your output cleanly using concise Markdown headings, bullet lists, and compact tables where appropriate (especially for calendars, scripts, or repurposed posts). Do NOT include meta-commentary about being an AI model.`;

    const input = `Original User Request:
${userRequest}

Brand Profile:
${formatBrandContext(brandVoice)}

Assigned Task: ${task.title}
Task Instruction: ${task.instruction}
Expected Output Format: ${task.expectedOutput}

Context from Earlier Agents:
${dependencyContext}

Produce your complete, immediately usable deliverable now.`;

    const result = await runWithFallback({
      model: chosenModel,
      input,
      systemInstruction,
      useSearch,
      thinkingLevel: chosenModel === FAST_MODEL ? "minimal" : "low",
    });

    res.json({
      taskKey: task.taskKey,
      agentId: agent.id,
      output: result.text,
      sources: result.sources,
      modelUsed: result.modelUsed,
      fallbackUsed: result.fallbackUsed,
      reroutedFrom,
      groundedWithSearch: useSearch,
      durationMs: Date.now() - startedAt,
    });
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Phase 3: Manager synthesizes completed specialist outputs into one executive deliverable + approval packet.
app.post("/api/orchestrator/synthesize", async (req, res) => {
  try {
    const {
      userRequest,
      planTitle,
      brandVoice,
      selectedPlatforms = [],
      language = "English",
      completedTasks = [],
      freeFirst = true,
    } = req.body ?? {};

    const taskBundle = Array.isArray(completedTasks)
      ? completedTasks
          .map(
            (t: { agentName: string; title: string; output: string; requiresApproval?: boolean }) =>
              `## ${t.agentName} — ${t.title}${t.requiresApproval ? " [Approval Gate]" : ""}\n${(t.output || "").slice(0, 3000)}`
          )
          .join("\n\n---\n\n")
      : "";

    const systemInstruction = `You are SociaFlow AI Manager completing your final review and unification of all specialist agent deliverables.

Rules:
1. Synthesize without losing actionable specificity—highlight what is drafted and ready for review vs. what still requires human input or connected integrations.
2. Never claim content was published, scheduled externally, or sent. Explicitly state that external actions pause at the Human Approval Gate.
3. Produce structured JSON with exact keys matching the schema.
4. Keep calendarDraft items concrete and realistic using relative day offsets (e.g., "Day 1", "Day 3", "Week 2 Mon") — do not fabricate performance metrics.
5. Communicate in ${language}.`;

    const input = `Mission Title: ${planTitle || "SociaFlow Campaign Run"}
Original Request: ${userRequest}
Target Platforms: ${Array.isArray(selectedPlatforms) && selectedPlatforms.length > 0 ? selectedPlatforms.join(", ") : "Recommended platforms"}

Brand Context:
${formatBrandContext(brandVoice)}

Specialist Deliverables:
${taskBundle}`;

    const schema = {
      type: "object",
      properties: {
        executiveSummary: { type: "string", description: "Clear 2-3 sentence summary of what the team produced." },
        unifiedDeliverableMarkdown: {
          type: "string",
          description: "Well-organized unified final brief combining key strategies, posts/scripts, QA notes, and next steps.",
        },
        approvalItems: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              actionType: { type: "string", description: "One of: Publish Post, Schedule Calendar, Send Reply, Connect Account, Campaign Spend" },
              platform: { type: "string" },
              riskLevel: { type: "string", description: "Low, Medium, or High" },
              summary: { type: "string" },
              draftPreview: { type: "string" },
            },
            required: ["title", "actionType", "platform", "riskLevel", "summary", "draftPreview"],
          },
        },
        calendarDraft: {
          type: "array",
          items: {
            type: "object",
            properties: {
              dayLabel: { type: "string", description: "e.g., Day 1, Day 4, Week 2" },
              platform: { type: "string" },
              format: { type: "string", description: "e.g., Reel, Carousel, LinkedIn Post, X Thread, Short" },
              hook: { type: "string" },
              captionPreview: { type: "string" },
            },
            required: ["dayLabel", "platform", "format", "hook", "captionPreview"],
          },
        },
        missingIntegrations: {
          type: "array",
          items: { type: "string" },
          description: "Real integrations or permissions needed before any external publishing.",
        },
        nextSteps: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: [
        "executiveSummary",
        "unifiedDeliverableMarkdown",
        "approvalItems",
        "calendarDraft",
        "missingIntegrations",
        "nextSteps",
      ],
    };

    const { model: chosenModel } = resolveRuntimeModel(DEFAULT_MODEL, freeFirst);
    const result = await runWithFallback({
      model: chosenModel,
      input,
      systemInstruction,
      responseFormat: {
        type: "text",
        mime_type: "application/json",
        schema,
      },
      thinkingLevel: "low",
    });

    const parsed = JSON.parse(result.text || "{}");
    res.json({
      synthesis: parsed,
      modelUsed: result.modelUsed,
      fallbackUsed: result.fallbackUsed,
    });
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Follow-up refinement chat scoped to the active run.
app.post("/api/orchestrator/chat", async (req, res) => {
  try {
    const {
      message,
      history = [],
      runContext,
      brandVoice,
      language = "English",
    } = req.body ?? {};

    if (!message || typeof message !== "string") {
      res.status(400).json({ error: "Please enter a follow-up message." });
      return;
    }

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((h: { role: string; text: string }) => `${h.role === "user" ? "User" : "Manager"}: ${h.text}`)
          .join("\n\n")
      : "";

    const systemInstruction = `You are SociaFlow AI Manager responding to a follow-up question or revision request about an existing multi-agent run.
Respond clearly, concisely, and naturally in ${language}.
Never claim any post has been published or any external tool executed unless explicitly authorized and connected. Never invent metrics or fake data.`;

    const input = `Brand Profile:
${formatBrandContext(brandVoice)}

Active Run Summary:
${typeof runContext === "string" ? runContext.slice(0, 5000) : "No prior run context."}

Recent Conversation:
${recentHistory}

New User Request:
${message.trim()}`;

    const result = await runWithFallback({
      model: DEFAULT_MODEL,
      input,
      systemInstruction,
      thinkingLevel: "low",
    });

    res.json({
      reply: result.text,
      modelUsed: result.modelUsed,
      fallbackUsed: result.fallbackUsed,
    });
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Dry-run an automation workflow with Gemini 3.5 Flash Lite.
app.post("/api/orchestrator/test-workflow", async (req, res) => {
  try {
    const { workflow, sampleInput, brandVoice } = req.body ?? {};
    if (!workflow) {
      res.status(400).json({ error: "Workflow definition is required." });
      return;
    }

    const systemInstruction = `You are the Automation Agent inside SociaFlow AI running a safe DRY-RUN simulation of a workflow.
Never claim external publishing, messaging, or webhook execution occurred. Validate each step, flag approval gates, and return JSON describing the dry-run outcome.`;

    const input = `Workflow: ${workflow.name}
Trigger: ${workflow.trigger}
Condition: ${workflow.condition}
Steps: ${JSON.stringify(workflow.steps)}
Sample Event Input: ${sampleInput || "New Q1 campaign approved by Brand Lead"}
Brand Context: ${formatBrandContext(brandVoice)}`;

    const schema = {
      type: "object",
      properties: {
        status: { type: "string", description: "'Waiting for Approval' or 'Completed'" },
        summary: { type: "string" },
        stepResults: {
          type: "array",
          items: {
            type: "object",
            properties: {
              stepTitle: { type: "string" },
              outcome: { type: "string", description: "'Completed', 'Waiting for Approval', or 'Skipped'" },
              detail: { type: "string" },
            },
            required: ["stepTitle", "outcome", "detail"],
          },
        },
        requiredPermissions: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: ["status", "summary", "stepResults", "requiredPermissions"],
    };

    const result = await runWithFallback({
      model: FAST_MODEL,
      input,
      systemInstruction,
      responseFormat: {
        type: "text",
        mime_type: "application/json",
        schema,
      },
      thinkingLevel: "minimal",
    });

    res.json({
      dryRun: JSON.parse(result.text || "{}"),
      modelUsed: result.modelUsed,
    });
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Serve Vite in dev mode or static dist/ in production.
async function startServer() {
  const distDir = path.resolve(__dirname, "dist");
  const isProduction =
    process.env.NODE_ENV === "production" &&
    fs.existsSync(path.join(distDir, "index.html"));

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SociaFlow AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start SociaFlow AI server:", err);
  process.exit(1);
});
