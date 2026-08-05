/**
 * geminiClient.js — @google/genai SDK Wrapper with Retry Logic
 * ═════════════════════════════════════════════════════════════
 * Uses the CURRENT @google/genai SDK (GoogleGenAI class), not the
 * legacy @google/generative-ai. Includes the same 429 retry logic
 * as MechMentor's wrapper, adapted to the new API surface.
 */

import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env') });

// ─── Initialize the SDK ─────────────────────────────────────────

const apiKey = process.env.GEMINI_API_KEY || '';

if (!apiKey || apiKey === 'your_gemini_api_key_here') {
  console.warn(
    '⚠  GEMINI_API_KEY is not set. Gemini features (NLP interpretation, ' +
    'explanations, material suggestions) will fail. Set it in .env at the project root.'
  );
}

const ai = new GoogleGenAI({ apiKey });
const MODEL_NAME = 'gemini-3.6-flash';

// ─── Error Classes ───────────────────────────────────────────────

export class RateLimitError extends Error {
  constructor(message) {
    super(message);
    this.name = 'RateLimitError';
    this.status = 429;
  }
}

export class QuotaExhaustedError extends Error {
  constructor(message) {
    super(message);
    this.name = 'QuotaExhaustedError';
    this.status = 429;
  }
}

// ─── Helpers ─────────────────────────────────────────────────────

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MAX_WAIT_MS = 15_000;

function isZeroQuota(error) {
  const msg = error?.message || '';
  return /\blimit:\s*0\b/i.test(msg);
}

function parseRetryDelay(error) {
  try {
    const msg = error.message || '';
    const match = msg.match(/retry in ([\d.]+)s/i);
    if (match) return parseFloat(match[1]);

    if (error.errorDetails && Array.isArray(error.errorDetails)) {
      for (const detail of error.errorDetails) {
        if (detail['@type']?.includes('RetryInfo') && detail.retryDelay) {
          return parseFloat(detail.retryDelay.replace('s', ''));
        }
      }
    }
  } catch (_) { /* fall through to exponential backoff */ }
  return null;
}

// ─── Main Export ─────────────────────────────────────────────────

/**
 * Generate content with automatic 429 retry logic.
 *
 * @param {string} prompt - The text prompt
 * @param {object} [options] - { maxRetries: 3, systemInstruction: '' }
 * @returns {Promise<string>} - The response text
 */
export async function generateWithRetry(prompt, options = {}) {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelay = 3000;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const requestConfig = {
        model: MODEL_NAME,
        contents: prompt,
      };
      if (options.systemInstruction) {
        requestConfig.config = { systemInstruction: options.systemInstruction };
      }

      const response = await ai.models.generateContent(requestConfig);
      return response.text;
    } catch (error) {
      console.error("Gemini API Error:", error);

      const is429 =
        error.status === 429 ||
        error.httpStatusCode === 429 ||
        (error.message && error.message.includes('429'));

      if (!is429) {
        // Pass the real error message back
        const errMsg = error.message || 'Unknown Gemini API Error';
        throw new Error(errMsg);
      }

      if (isZeroQuota(error)) {
        throw new QuotaExhaustedError(
          'This Gemini API key has zero free-tier quota. ' +
          'Link a billing account at aistudio.google.com — retrying will not help.'
        );
      }

      if (attempt === maxRetries) {
        throw new RateLimitError(
          'Gemini API rate limit exceeded. Please wait a minute and try again.'
        );
      }

      const geminiDelay = parseRetryDelay(error);
      const jitter = Math.random() * 1000;
      const rawWaitMs = geminiDelay
        ? geminiDelay * 1000 + jitter
        : baseDelay * Math.pow(2, attempt) + jitter;
      const waitMs = Math.min(rawWaitMs, MAX_WAIT_MS);

      console.warn(
        `[geminiRetry] 429 on attempt ${attempt + 1}/${maxRetries + 1}. ` +
        `Retrying in ${(waitMs / 1000).toFixed(1)}s...`
      );

      await sleep(waitMs);
    }
  }
}
