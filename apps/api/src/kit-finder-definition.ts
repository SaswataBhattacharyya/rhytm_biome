/**
 * Kit finder definition v0 (placeholder), served by GET /v1/kit-finder.
 * Copy of design-lab/shared/src/storefront/kit-finder-v0.json, the app's
 * bundled offline copy. test/kit-finder.test.ts fails if the two differ.
 * Approved questions and rules replace this through a new version.
 */
export const KIT_FINDER_DEFINITION = 
{
  "schema": 1,
  "version": "v0-placeholder-2026-12-10",
  "status": "placeholder",
  "intro": {
    "title": "Find the right kit",
    "body": "Answer a few quick questions and we’ll suggest where to start. It takes about two minutes.",
    "note": "This is a suggestion, not a diagnosis. If you aren’t signed in, your answers stay on this phone."
  },
  "questions": [
    {
      "id": "who",
      "prompt": "Who is this for?",
      "type": "single",
      "options": [
        { "id": "me", "label": "Just me" },
        { "id": "couple", "label": "Me and my partner" },
        { "id": "baby", "label": "My baby", "soon": true },
        { "id": "pet", "label": "My pet", "soon": true }
      ]
    },
    {
      "id": "area",
      "prompt": "What would you like to understand?",
      "help": "Pick up to 2.",
      "type": "multi",
      "max": 2,
      "showIf": [{ "q": "who", "any": ["me", "couple"] }],
      "options": [
        { "id": "gut", "label": "Digestion and gut" },
        { "id": "vaginal", "label": "Vaginal health" },
        { "id": "intimate", "label": "Intimate health with a partner" },
        { "id": "skin", "label": "Skin" },
        { "id": "scalp", "label": "Scalp" }
      ]
    },
    {
      "id": "gut_symptoms",
      "prompt": "Which of these do you notice?",
      "help": "Pick all that apply.",
      "type": "multi",
      "showIf": [{ "q": "area", "any": ["gut"] }],
      "options": [
        { "id": "bloating", "label": "Bloating" },
        { "id": "gas", "label": "A lot of gas" },
        { "id": "constipation", "label": "Constipation" },
        { "id": "loose", "label": "Loose or urgent stools" },
        { "id": "burning", "label": "Burning when passing stool, for example after spicy food" },
        { "id": "irregular", "label": "Irregular bowel habits" },
        { "id": "none", "label": "None, I just want to check", "exclusive": true }
      ]
    },
    {
      "id": "gut_context",
      "prompt": "Do any of these apply to you?",
      "help": "This helps us pick the right gut journey.",
      "type": "single",
      "showIf": [{ "q": "area", "any": ["gut"] }],
      "options": [
        { "id": "glp1", "label": "I take GLP-1 medication" },
        { "id": "protein", "label": "I eat a high-protein diet or take protein supplements" },
        { "id": "neither", "label": "Neither" },
        { "id": "skip", "label": "I’d rather not say" }
      ]
    },
    {
      "id": "partner",
      "prompt": "Do you have regular intercourse with a partner?",
      "type": "single",
      "showIf": [{ "q": "area", "any": ["vaginal", "intimate"] }],
      "options": [
        { "id": "yes", "label": "Yes" },
        { "id": "no", "label": "No" },
        { "id": "skip", "label": "I’d rather not say" }
      ]
    },
    {
      "id": "after_sex",
      "prompt": "Do symptoms tend to appear after sex, sometimes a day later?",
      "type": "single",
      "showIf": [{ "q": "partner", "any": ["yes"] }],
      "options": [
        { "id": "yes", "label": "Yes" },
        { "id": "no", "label": "No" },
        { "id": "unsure", "label": "Not sure" }
      ]
    },
    {
      "id": "partner_test",
      "prompt": "Would your partner test too?",
      "help": "The Intimate Health kit has a swab for each partner.",
      "type": "single",
      "showIf": [{ "q": "partner", "any": ["yes"] }],
      "options": [
        { "id": "yes", "label": "Yes" },
        { "id": "no", "label": "No" },
        { "id": "unsure", "label": "Not sure" }
      ]
    },
    {
      "id": "skin_focus",
      "prompt": "What’s your main skin concern?",
      "type": "single",
      "showIf": [{ "q": "area", "any": ["skin"] }],
      "options": [
        { "id": "acne", "label": "Acne or breakouts" },
        { "id": "general", "label": "Dryness, sensitivity or general skin health" }
      ]
    },
    {
      "id": "goal",
      "prompt": "What would you like from this?",
      "type": "single",
      "showIf": [{ "q": "who", "any": ["me", "couple"] }],
      "options": [
        { "id": "once", "label": "A one-time picture" },
        { "id": "track", "label": "To follow changes over time" },
        { "id": "routine", "label": "A routine with products" },
        { "id": "unsure", "label": "Not sure yet" }
      ]
    },
    {
      "id": "safety",
      "prompt": "Do any of these apply right now?",
      "help": "Placeholder list until the clinical team writes it.",
      "type": "multi",
      "showIf": [{ "q": "who", "any": ["me", "couple"] }],
      "options": [
        { "id": "blood", "label": "Blood in stool, or black stools" },
        { "id": "weight", "label": "Weight loss I can’t explain" },
        { "id": "pain", "label": "Severe or worsening pain" },
        { "id": "fever", "label": "Fever" },
        { "id": "pregnant", "label": "I’m pregnant" },
        { "id": "none", "label": "None of these", "exclusive": true }
      ]
    }
  ],
  "targets": [
    { "key": "glp-1-gut", "type": "journey", "id": "glp-1-gut" },
    { "key": "high-protein-gut", "type": "journey", "id": "high-protein-gut" },
    { "key": "intimate-health", "type": "journey", "id": "intimate-health", "option": "couples" },
    { "key": "vaginal-wellness", "type": "journey", "id": "vaginal-wellness" },
    { "key": "acne-prone-skin", "type": "journey", "id": "acne-prone-skin" },
    { "key": "skin-wellness", "type": "journey", "id": "skin-wellness" },
    { "key": "scalp-health", "type": "journey", "id": "scalp-health", "soon": true },
    { "key": "gut-wellness", "type": "journey", "id": "gut-wellness" },
    { "key": "rhythm-intimate-gel", "type": "product", "id": "rhythm-intimate-gel" },
    { "key": "soon-babies", "type": "soon", "id": "babies" },
    { "key": "soon-pets", "type": "soon", "id": "pets" }
  ],
  "fallback": "gut-wellness",
  "exits": [
    { "when": [{ "q": "who", "any": ["baby"] }], "target": "soon-babies" },
    { "when": [{ "q": "who", "any": ["pet"] }], "target": "soon-pets" }
  ],
  "rules": [
    { "when": [{ "q": "area", "any": ["gut"] }], "add": { "gut-wellness": 2 }, "explains": ["glp-1-gut", "high-protein-gut"], "reason": "You want to understand your digestion and gut." },
    { "when": [{ "q": "gut_symptoms", "any": ["bloating", "gas", "constipation", "loose", "burning", "irregular"] }], "per": "gut_symptoms", "add": { "gut-wellness": 1 }, "explains": ["glp-1-gut", "high-protein-gut"], "reason": "You notice: {answers}." },
    { "when": [{ "q": "gut_context", "any": ["glp1"] }], "add": { "glp-1-gut": 5 }, "reason": "You take GLP-1 medication." },
    { "when": [{ "q": "gut_context", "any": ["protein"] }], "add": { "high-protein-gut": 5 }, "reason": "You eat a high-protein diet or take protein supplements." },
    { "when": [{ "q": "area", "any": ["vaginal"] }], "add": { "vaginal-wellness": 3 }, "reason": "You want to understand your vaginal health." },
    { "when": [{ "q": "area", "any": ["intimate"] }], "add": { "intimate-health": 3 }, "reason": "You’re interested in intimate health with a partner." },
    { "when": [{ "q": "who", "any": ["couple"] }, { "q": "area", "any": ["vaginal", "intimate"] }], "add": { "intimate-health": 3 }, "reason": "You’re testing as a couple." },
    { "when": [{ "q": "partner", "any": ["no"] }], "add": { "vaginal-wellness": 3 }, "reason": "You don’t have regular intercourse with a partner right now." },
    { "when": [{ "q": "partner", "any": ["yes"] }], "add": { "intimate-health": 1 }, "reason": "You have a regular partner." },
    { "when": [{ "q": "after_sex", "any": ["yes"] }], "add": { "intimate-health": 2 }, "reason": "Symptoms tend to appear after sex." },
    { "when": [{ "q": "partner_test", "any": ["yes"] }], "add": { "intimate-health": 3 }, "reason": "Your partner would test too." },
    { "when": [{ "q": "partner_test", "any": ["no"] }], "add": { "vaginal-wellness": 2 }, "reason": "Your partner wouldn’t test." },
    { "when": [{ "q": "area", "any": ["skin"] }], "add": { "skin-wellness": 2 }, "explains": ["acne-prone-skin"], "reason": "You want to understand your skin." },
    { "when": [{ "q": "skin_focus", "any": ["acne"] }], "add": { "acne-prone-skin": 4 }, "reason": "Acne or breakouts are your main concern." },
    { "when": [{ "q": "skin_focus", "any": ["general"] }], "add": { "skin-wellness": 2 }, "reason": "You’re looking at general skin health." },
    { "when": [{ "q": "area", "any": ["scalp"] }], "add": { "scalp-health": 4 }, "reason": "You want to understand your scalp." }
  ],
  "alternatives": [
    {
      "when": [{ "q": "partner_test", "any": ["no"] }],
      "best": ["intimate-health"],
      "alternative": "vaginal-wellness",
      "label": "If the partner with a vagina wants to test on her own"
    },
    {
      "when": [{ "q": "goal", "any": ["routine"] }],
      "best": ["vaginal-wellness", "intimate-health"],
      "alternative": "rhythm-intimate-gel",
      "label": "For your routine"
    }
  ],
  "notes": [
    {
      "when": [{ "q": "partner_test", "any": ["no"] }],
      "best": ["intimate-health"],
      "text": "This kit tests both partners. There isn’t a kit for one male partner on his own."
    }
  ],
  "plans": {
    "question": "goal",
    "labels": {
      "once": { "title": "Kit only", "detail": "One test for a one-time picture." },
      "track": { "title": "Yearly plan", "detail": "Three kits across the year, with check-ins between tests." },
      "routine": { "title": "Kit + products", "detail": "The kit with the journey’s care products." },
      "unsure": { "title": "Kit only", "detail": "Start with one test. You can add more later." }
    }
  },
  "safety": {
    "question": "safety",
    "none": "none",
    "title": "Please talk to a doctor first",
    "body": "Some of what you’ve told us needs a doctor’s advice before a home test. A microbiome test doesn’t replace medical care."
  }
} as const;
