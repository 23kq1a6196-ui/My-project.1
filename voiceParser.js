/**
 * Module 2: Voice Recognition & Natural Language Command Parser
 * Converts spoken or typed grocery commands into structured cart actions.
 */
window.T2M_VOICE = (function () {
  'use strict';

  /**
   * Parses commands like:
   * - "add 2 basmati rice"
   * - "add 3 milk and 1 atta"
   * - "remove 1 milk"
   */
  function parseCommand(rawText) {
    const text = (rawText || '').trim();
    if (!text) return [];

    const segments = text.split(/\band\b|,|&/i).map((s) => s.trim()).filter(Boolean);
    const parsed = [];

    segments.forEach((seg) => {
      const action = /\b(remove|delete|drop)\b/i.test(seg) ? 'remove' : 'add';
      const cleaned = seg
        .replace(/\b(add|buy|put|get|want|need|please|remove|delete|drop|kg|kgs|kilo|g|grams|packet|packets|pack|packs|litre|liter|l|ml|pcs|piece|pieces|of)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const numMatch = cleaned.match(/\b(\d+)\b/);
      const qty = numMatch ? Math.max(1, parseInt(numMatch[1], 10)) : 1;
      const itemQuery = cleaned.replace(/\b\d+\b/g, '').trim();

      if (itemQuery) {
        parsed.push({ action, qty, itemQuery });
      }
    });

    return parsed;
  }

  function startListening(callbacks) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      if (callbacks.onUnsupported) callbacks.onUnsupported();
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      if (callbacks.onStart) callbacks.onStart();

      rec.onresult = (ev) => {
        const transcript = ev.results[0][0].transcript;
        if (callbacks.onResult) callbacks.onResult(transcript);
      };
      rec.onerror = () => {
        if (callbacks.onError) callbacks.onError();
      };
      rec.onend = () => {
        if (callbacks.onEnd) callbacks.onEnd();
      };
      rec.start();
    } catch (e) {
      if (callbacks.onError) callbacks.onError();
    }
  }

  return { parseCommand, startListening };
})();
