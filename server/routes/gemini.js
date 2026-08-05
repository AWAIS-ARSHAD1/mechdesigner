/**
 * gemini.js — Gemini NLP-Only Endpoints
 * ══════════════════════════════════════
 * Gemini is used ONLY for:
 *   (a) Interpreting natural-language user answers into structured data
 *   (b) Explaining engineering concepts in plain language
 *   (c) Suggesting candidate materials based on design constraints
 *
 * It NEVER computes numeric engineering results.
 */

import { generateWithRetry, RateLimitError, QuotaExhaustedError } from '../utils/geminiClient.js';
import { getAllMaterials, getMaterialById } from '../engine/materials.js';

export default function setupGeminiRoutes(router) {

  // ─── Interpret natural-language into structured inputs ────────

  router.post('/gemini/interpret', async (req, res, next) => {
    try {
      const { userMessage, stepContext } = req.body;
      if (!userMessage) {
        return res.status(400).json({ error: 'userMessage is required' });
      }

      const prompt = `You are an input parser for a mechanical engineering design wizard. The user is answering a question about: ${stepContext || 'a design parameter'}.

Their response is: "${userMessage}"

Extract the structured data from their response. Respond ONLY with valid JSON, no markdown fences, no explanation. The JSON should contain whichever of these fields are relevant:
- surfaceFinish: one of "ground", "machined", "hotRolled", "asForged"
- diameter_mm: a number
- sectionType: one of "rotatingRound", "nonRotatingRound", "rectangular"
- h_mm: height for rectangular section
- b_mm: width for rectangular section
- loadType: one of "bending", "axial", "torsion"
- temperature_C: a number
- reliability: a number (percentage like 90, 99, 99.9)
- kf_override: a number
- materialQuery: a search string for the material database

Only include fields that the user's response provides information about.`;

      const responseText = await generateWithRetry(prompt, {
        systemInstruction: 'You are a precise data extraction assistant. Return only valid JSON with no markdown code fences.',
      });

      let parsed;
      try {
        const cleaned = responseText.replace(/^```json\n?/m, '').replace(/\n?```$/m, '').trim();
        parsed = JSON.parse(cleaned);
      } catch {
        return res.status(500).json({ error: 'Failed to parse AI response as JSON', raw: responseText });
      }

      res.json(parsed);
    } catch (error) {
      if (error instanceof QuotaExhaustedError) {
        return res.status(429).json({ status: 429, message: error.message, reason: 'zero_quota' });
      }
      if (error instanceof RateLimitError) {
        return res.status(429).json({ status: 429, message: error.message });
      }
      next(error);
    }
  });

  // ─── Explain a concept in plain language ─────────────────────

  router.post('/gemini/explain', async (req, res, next) => {
    try {
      const { concept } = req.body;
      if (!concept) {
        return res.status(400).json({ error: 'concept is required' });
      }

      const prompt = `You are a helpful mechanical engineering tutor. Explain the following concept clearly and concisely for an undergraduate mechanical engineering student studying fatigue and endurance limits (Shigley's context):

Concept: ${concept}

Keep it to 2-4 paragraphs. Use simple analogies where helpful. Do NOT compute any specific numbers or solve any problem — just explain the concept.`;

      const responseText = await generateWithRetry(prompt, {
        systemInstruction: 'You are a mechanical engineering tutor. Explain concepts clearly. Never compute specific numeric results.',
      });

      res.json({ explanation: responseText });
    } catch (error) {
      if (error instanceof QuotaExhaustedError) {
        return res.status(429).json({ status: 429, message: error.message, reason: 'zero_quota' });
      }
      if (error instanceof RateLimitError) {
        return res.status(429).json({ status: 429, message: error.message });
      }
      next(error);
    }
  });

  // ─── Suggest materials from the database ─────────────────────

  router.post('/gemini/suggest-materials', async (req, res, next) => {
    try {
      const { constraints } = req.body;
      if (!constraints) {
        return res.status(400).json({ error: 'constraints is required' });
      }

      const allMaterials = getAllMaterials();
      const materialSummary = allMaterials.map(m =>
        `${m.id}: ${m.name} (${m.condition}) — Sut=${m.Sut_MPa}MPa, Sy=${m.Sy_MPa ?? 'N/A'}MPa, category=${m.category}`
      ).join('\n');

      const prompt = `You are a materials selection advisor for mechanical engineering. A student needs help choosing a material for their design.

Their design constraints (in their own words):
"${constraints}"

Available materials in the database:
${materialSummary}

Select the 2-3 best candidate materials from this list. For each, explain WHY it's a good fit for their stated constraints.

Respond ONLY with valid JSON (no markdown fences), in this exact format:
[
  {
    "materialId": "the-exact-id-from-the-list",
    "reasoning": "2-3 sentences explaining why this material fits"
  }
]

IMPORTANT: Only select materials from the list above. Use the exact id strings.`;

      const responseText = await generateWithRetry(prompt, {
        systemInstruction: 'You are a materials engineering advisor. Return only valid JSON. Select only from the provided materials list. Never invent material properties.',
      });

      let suggestions;
      try {
        const cleaned = responseText.replace(/^```json\n?/m, '').replace(/\n?```$/m, '').trim();
        suggestions = JSON.parse(cleaned);
      } catch {
        return res.status(500).json({ error: 'Failed to parse AI material suggestions', raw: responseText });
      }

      // Attach ACTUAL material properties from the database (not from Gemini)
      const enriched = suggestions
        .map(s => {
          const material = getMaterialById(s.materialId);
          if (!material) return null;
          return {
            ...material,
            reasoning: s.reasoning,
          };
        })
        .filter(Boolean);

      res.json(enriched);
    } catch (error) {
      if (error instanceof QuotaExhaustedError) {
        return res.status(429).json({ status: 429, message: error.message, reason: 'zero_quota' });
      }
      if (error instanceof RateLimitError) {
        return res.status(429).json({ status: 429, message: error.message });
      }
      next(error);
    }
  });
}
