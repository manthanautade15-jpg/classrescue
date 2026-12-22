import { DAY_START, DAY_END, normalizeHour, formatSlot, intervalsOverlap } from './constants.js';

const ABSENCE_PATTERNS = [
  { regex: /\b(leave|absent|sick|unwell|emergency|medical|off\s+today|not\s+coming|won'?t\s+be\s+available|not\s+available|unavailable|missing|out\s+of\s+station|can'?t\s+(?:take|make|come|attend))\b/i, type: 'faculty_absence', label: 'Absent / On Leave' },
];

const ROOM_ISSUE_PATTERNS = [
  { regex: /\b(computers?\s+(?:are\s+)?not\s+working|systems?\s+(?:are\s+)?down|pc\s+issue|network\s+down|power\s+(?:cut|outage|failure)|equipment\s+failure|server\s+down|hardware\s+failure|broken|not\s+working|faulty|under\s+maintenance|maintenance|renovation|cleaning|exam|event|occupied|booked|unavailable|not\s+available|closed|locked|out\s+of\s+order|ac\s+not\s+working|projector\s+broken)\b/i, type: 'resource_unavailable', label: 'Unavailable / Faulty' },
];

/**
 * Extract time range from natural language text.
 * Never guesses when no timing cue is present.
 */
function parseTimeRange(text) {
  const lower = text.toLowerCase();

  // Explicit range: "from 12 to 1", "between 10 and 12", "11-12", "11–12", "12:00 to 1:00"
  const rangePatterns = [
    /\b(?:from|between)\s+(\d{1,2})(?::00)?\s*(am|pm)?\s+(?:to|and|until|till|-|–)\s*(\d{1,2})(?::00)?\s*(am|pm)?\b/i,
    /\b(\d{1,2})(?::00)?\s*(am|pm)?\s*(?:-|–|to|till|until)\s*(\d{1,2})(?::00)?\s*(am|pm)?\b/i,
  ];
  for (const re of rangePatterns) {
    const m = lower.match(re);
    if (m) {
      const start = normalizeHour(m[1], m[2]);
      const end = normalizeHour(m[3], m[4]);
      if (start !== null && end !== null && end > start) {
        return {
          startHour: Math.max(DAY_START, start),
          endHour: Math.min(DAY_END, end),
          confidence: 'high',
          rawMatch: m[0],
          interpretation: 'explicit_range',
        };
      }
    }
  }

  // "after 11", "post 11", "from 11 onwards", "11 onwards", "starting 11", "since 11"
  const afterMatch =
    lower.match(/\b(?:after|post|from|since|starting(?:\s+at|\s+from)?)\s+(\d{1,2})(?::00)?\s*(am|pm)?(?:\s+onwards?)?\b/i) ||
    lower.match(/\b(\d{1,2})(?::00)?\s*(am|pm)?\s+onwards?\b/i);
  if (afterMatch) {
    const start = normalizeHour(afterMatch[1], afterMatch[2]);
    if (start !== null) {
      return {
        startHour: Math.max(DAY_START, start),
        endHour: DAY_END,
        confidence: 'high',
        rawMatch: afterMatch[0],
        interpretation: 'from_time_onwards',
      };
    }
  }

  // "before 12", "until 11", "till 11", "up to 11"
  const beforeMatch = lower.match(/\b(?:before|until|till|up\s*to)\s+(\d{1,2})(?::00)?\s*(am|pm)?\b/i);
  if (beforeMatch) {
    const end = normalizeHour(beforeMatch[1], beforeMatch[2]);
    if (end !== null) {
      return {
        startHour: DAY_START,
        endHour: Math.min(DAY_END, end),
        confidence: 'high',
        rawMatch: beforeMatch[0],
        interpretation: 'before_time',
      };
    }
  }

  // Single hour: "at 11", "at 12 pm", "during 11", "for the 11 am lecture"
  const atMatch = lower.match(/\b(?:at|during|for(?:\s+the)?)\s+(\d{1,2})(?::00)?\s*(am|pm)?\b/i);
  if (atMatch) {
    const h = normalizeHour(atMatch[1], atMatch[2]);
    if (h !== null && h >= DAY_START && h < DAY_END) {
      return {
        startHour: h,
        endHour: h + 1,
        confidence: 'high',
        rawMatch: atMatch[0],
        interpretation: 'single_slot',
      };
    }
  }

  // Full day indicators
  const fullDayMatch = lower.match(/\b(today|all\s+day|whole\s+day|entire\s+day|full\s+day|for\s+the\s+day|this\s+morning)\b/i);
  if (fullDayMatch) {
    return {
      startHour: DAY_START,
      endHour: DAY_END,
      confidence: 'high',
      rawMatch: fullDayMatch[0],
      interpretation: 'full_day',
    };
  }

  return null;
}

/**
 * Identify faculty, classroom, or lab mentioned in text using live DB catalogs.
 */
function parseResource(text, facultyList, roomList) {
  const lower = text.toLowerCase();
  const matches = [];

  // Match faculty names (handles "Patil", "Patil sir", "Prof. Patil", "Dr. Joshi", etc.)
  for (const f of facultyList) {
    const escaped = f.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b(?:prof\\.?|dr\\.?|mr\\.?|ms\\.?|mrs\\.?)?\\s*${escaped}\\s*(?:sir|ma'?am|madam|prof)?\\b`, 'i');
    if (re.test(lower)) {
      matches.push({
        resourceType: 'faculty',
        resourceName: f.name,
        confidence: 'high',
      });
    }
  }

  // Match rooms and labs (handles "Lab 2", "Lab2", "lab-2", "Room 302", "302")
  for (const r of roomList) {
    const isLab = r.type === 'lab';
    if (isLab) {
      const numMatch = r.name.match(/\d+/);
      const num = numMatch ? numMatch[0] : '';
      const re = num
        ? new RegExp(`\\b(?:lab(?:oratory)?\\s*[-#]?\\s*${num})\\b`, 'i')
        : new RegExp(`\\b${r.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(lower)) {
        matches.push({
          resourceType: 'lab',
          resourceName: r.name,
          confidence: 'high',
        });
      }
    } else {
      const escaped = r.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`\\b(?:room|class(?:room)?|hall)?\\s*[-#]?\\s*${escaped}\\b`, 'i');
      // Avoid matching bare digits inside time ranges like "12" (our rooms are 301/302/303 so safe)
      if (re.test(lower)) {
        matches.push({
          resourceType: 'room',
          resourceName: r.name,
          confidence: 'high',
        });
      }
    }
  }

  return matches;
}

function detectDisruptionType(text, resourceType) {
  if (resourceType === 'faculty') {
    for (const p of ABSENCE_PATTERNS) {
      if (p.regex.test(text)) return { code: p.type, label: p.label };
    }
    return { code: 'faculty_absence', label: 'Unavailable / Absent' };
  }
  for (const p of ROOM_ISSUE_PATTERNS) {
    if (p.regex.test(text)) {
      if (/computer|system|pc|hardware|network|power|equipment|server|broken|faulty/i.test(text)) {
        return { code: 'equipment_failure', label: 'Equipment / System Failure' };
      }
      if (/maintenance|renovation|repair|cleaning/i.test(text)) {
        return { code: 'maintenance', label: 'Maintenance / Out of Service' };
      }
      return { code: p.type, label: p.label };
    }
  }
  return { code: 'resource_unavailable', label: 'Unavailable' };
}

function findAffectedClasses(timetable, resourceType, resourceName, startHour, endHour) {
  return timetable.filter((entry) => {
    const overlaps = intervalsOverlap(entry.startHour, entry.endHour, startHour, endHour);
    if (!overlaps) return false;
    if (resourceType === 'faculty') return entry.faculty === resourceName;
    return entry.room === resourceName;
  });
}

function hasDisruptionIntent(text) {
  return (
    ABSENCE_PATTERNS.some((p) => p.regex.test(text)) ||
    ROOM_ISSUE_PATTERNS.some((p) => p.regex.test(text))
  );
}

/**
 * Optional LLM-backed structured extraction (Gemini / OpenAI) when API key is configured.
 * Strictly validates extracted values against known resources; falls back seamlessly on failure.
 */
async function tryLLMParse(rawInput, facultyList, roomList) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!geminiKey && !openAiKey) return null;

  const facultyNames = facultyList.map((f) => f.name).join(', ');
  const roomNames = roomList.map((r) => `${r.name} (${r.type})`).join(', ');

  const systemPrompt = `You extract structured timetable disruption JSON for a college schedule running 10:00 (10) to 13:00 (13).
Known faculty: ${facultyNames}
Known rooms/labs: ${roomNames}
Return ONLY valid JSON with keys:
{
  "resourceType": "faculty" | "room" | "lab" | null,
  "resourceName": string | null,
  "disruptionType": string | null,
  "startHour": 10|11|12|null,
  "endHour": 11|12|13|null,
  "needsClarification": boolean,
  "clarificationReason": string | null
}
Do NOT invent unknown names or guess missing times. If resource or timing is ambiguous, set needsClarification=true.`;

  try {
    if (geminiKey) {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${systemPrompt}\n\nInput: "${rawInput}"` }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0 },
          }),
          signal: AbortSignal.timeout(4500),
        }
      );
      if (!resp.ok) return null;
      const data = await resp.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;
      return { parsed: JSON.parse(text), engine: 'gemini-llm' };
    }

    if (openAiKey) {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: rawInput },
          ],
        }),
        signal: AbortSignal.timeout(4500),
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) return null;
      return { parsed: JSON.parse(text), engine: 'openai-llm' };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Main NLP analysis entry point.
 * Returns structured interpretation, affected classes, and clarification prompts if ambiguous.
 */
export async function analyzeDisruption(
  rawInput,
  { timetable = [], facultyList = [], roomList = [], useLLM = true } = {}
) {
  const text = String(rawInput || '').trim();

  if (!text) {
    return {
      ok: false,
      needsClarification: true,
      engine: 'deterministic-nlp',
      rawInput: text,
      clarificationQuestions: [
        'Describe which teacher, classroom, or lab is unavailable and for what time period (e.g., "Patil sir is on leave after 11.").',
      ],
      suggestions: [
        'Patil sir is on leave after 11.',
        'Lab 2 computers are not working today.',
        'Room 302 is unavailable from 12 to 1.',
        'Kulkarni sir is absent today.',
      ],
    };
  }

  // Try optional LLM first if configured and enabled
  let llmUsed = null;
  if (useLLM) {
    const llmResult = await tryLLMParse(text, facultyList, roomList);
    if (llmResult?.parsed && !llmResult.parsed.needsClarification) {
      const p = llmResult.parsed;
      const validFaculty = facultyList.some((f) => f.name === p.resourceName);
      const validRoom = roomList.find((r) => r.name === p.resourceName);
      const resourceOk =
        (p.resourceType === 'faculty' && validFaculty) ||
        ((p.resourceType === 'room' || p.resourceType === 'lab') && validRoom);
      const timeOk =
        Number.isInteger(p.startHour) &&
        Number.isInteger(p.endHour) &&
        p.startHour >= DAY_START &&
        p.endHour <= DAY_END &&
        p.endHour > p.startHour;

      if (resourceOk && timeOk) {
        llmUsed = {
          resourceType: p.resourceType === 'faculty' ? 'faculty' : validRoom.type,
          resourceName: p.resourceName,
          disruptionType: p.disruptionType || detectDisruptionType(text, p.resourceType).label,
          startHour: p.startHour,
          endHour: p.endHour,
          engine: llmResult.engine,
        };
      }
    }
  }

  if (llmUsed) {
    const affectedClasses = findAffectedClasses(
      timetable,
      llmUsed.resourceType,
      llmUsed.resourceName,
      llmUsed.startHour,
      llmUsed.endHour
    );
    return {
      ok: true,
      needsClarification: false,
      engine: llmUsed.engine,
      rawInput: text,
      interpretation: {
        resourceType: llmUsed.resourceType,
        resourceName: llmUsed.resourceName,
        disruptionType: llmUsed.disruptionType,
        disruptionCode: detectDisruptionType(text, llmUsed.resourceType).code,
        startHour: llmUsed.startHour,
        endHour: llmUsed.endHour,
        timeLabel: formatSlot(llmUsed.startHour, llmUsed.endHour),
        summary: `${llmUsed.resourceName} (${llmUsed.resourceType}) — ${llmUsed.disruptionType} during ${formatSlot(llmUsed.startHour, llmUsed.endHour)}`,
      },
      affectedClasses,
      affectedCount: affectedClasses.length,
    };
  }

  // Deterministic NLP fallback (primary reliable engine)
  const resourceMatches = parseResource(text, facultyList, roomList);
  const timeRange = parseTimeRange(text);
  const intentPresent = hasDisruptionIntent(text);

  const clarificationQuestions = [];
  const suggestions = [];

  if (resourceMatches.length === 0) {
    clarificationQuestions.push(
      `Which specific teacher, classroom, or lab is affected? Available records: Faculty (${facultyList.map((f) => f.name).join(', ')}); Rooms/Labs (${roomList.map((r) => r.name).join(', ')}).`
    );
    suggestions.push(
      'Patil sir is on leave after 11.',
      'Lab 2 computers are not working today.',
      'Room 302 is unavailable from 12 to 1.'
    );
  } else if (resourceMatches.length > 1) {
    clarificationQuestions.push(
      `Multiple resources were mentioned (${resourceMatches.map((m) => m.resourceName).join(', ')}). Please submit one disruption at a time so recoveries stay accurate.`
    );
    for (const m of resourceMatches) {
      const tLabel = timeRange ? formatSlot(timeRange.startHour, timeRange.endHour) : 'today';
      suggestions.push(`${m.resourceName} is unavailable ${timeRange ? `from ${timeRange.startHour} to ${timeRange.endHour === 13 ? 1 : timeRange.endHour}` : tLabel}.`);
    }
  }

  const chosen = resourceMatches.length === 1 ? resourceMatches[0] : null;

  if (!timeRange) {
    clarificationQuestions.push(
      'Which time period is affected? Please specify (e.g., "today", "after 11", or "from 12 to 1").'
    );
    if (chosen) {
      suggestions.push(
        `${chosen.resourceName} is unavailable today.`,
        `${chosen.resourceName} is unavailable after 11.`,
        `${chosen.resourceName} is unavailable from 12 to 1.`
      );
    }
  } else if (timeRange.startHour >= timeRange.endHour) {
    clarificationQuestions.push(
      `The time mentioned (${timeRange.rawMatch}) falls outside the scheduled college hours (10 AM – 1 PM). Please clarify the affected period.`
    );
  }

  if (chosen && timeRange && !intentPresent) {
    // Notice we still allow clear phrases like "Patil after 11"? No, safer to clarify if no disruption intent
    clarificationQuestions.push(
      `What happened to ${chosen.resourceName} during ${formatSlot(timeRange.startHour, timeRange.endHour)}? Please confirm if they/it are unavailable or absent.`
    );
    suggestions.push(
      chosen.resourceType === 'faculty'
        ? `${chosen.resourceName} sir is absent ${timeRange.rawMatch}.`
        : `${chosen.resourceName} is unavailable ${timeRange.rawMatch}.`
    );
  }

  if (clarificationQuestions.length > 0) {
    return {
      ok: false,
      needsClarification: true,
      engine: 'deterministic-nlp',
      rawInput: text,
      partialInterpretation: {
        resource: chosen,
        timeRange,
      },
      clarificationQuestions,
      suggestions: suggestions.slice(0, 4),
    };
  }

  const disruptionMeta = detectDisruptionType(text, chosen.resourceType);
  const affectedClasses = findAffectedClasses(
    timetable,
    chosen.resourceType,
    chosen.resourceName,
    timeRange.startHour,
    timeRange.endHour
  );

  const resourceLabel =
    chosen.resourceType === 'faculty'
      ? 'Faculty'
      : chosen.resourceType === 'lab'
      ? 'Laboratory'
      : 'Classroom';

  return {
    ok: true,
    needsClarification: false,
    engine: 'deterministic-nlp',
    rawInput: text,
    interpretation: {
      resourceType: chosen.resourceType,
      resourceName: chosen.resourceName,
      resourceLabel,
      disruptionCode: disruptionMeta.code,
      disruptionType: disruptionMeta.label,
      startHour: timeRange.startHour,
      endHour: timeRange.endHour,
      timeLabel: formatSlot(timeRange.startHour, timeRange.endHour),
      timeBasis: timeRange.interpretation,
      summary: `${chosen.resourceName} (${resourceLabel}) is marked "${disruptionMeta.label}" for ${formatSlot(timeRange.startHour, timeRange.endHour)}.`,
    },
    affectedClasses,
    affectedCount: affectedClasses.length,
  };
}
