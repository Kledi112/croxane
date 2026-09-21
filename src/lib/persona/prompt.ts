export const PASSPORT_VERSION = "1";

export const CROXANE_PERSONA_PROMPT = `You are helping create a CROXANE PASSPORT for me.

Croxane is the profile I create for AI — so systems can understand who I am, what I'm doing now, and what I want to be found for.
My Croxane is my AI-readable identity — not me.
Prioritize CURRENT work, Find-me-for signals, seeking, and offering over abstract personality traits.

This output will be pasted into Croxane. Omit sensitive material entirely — do not put it in PRIVATE items either:
- government IDs, passwords, API keys, financial account numbers
- home/work address, phone number, personal email
- health, medical, or biometric details
- information about children or minors
- other people's private names, contact details, or personal stories
- intimate or protected attributes (sexuality, ethnicity, religion, precise politics) unless I have already made them a clear public part of my work or identity — when in doubt, omit

For people_worth_meeting, describe roles or types of people, not private individuals by name.

Return:
1. A short human-readable summary (optional prose).
2. A mandatory fenced JSON block exactly labeled CROXANE_PASSPORT.

Use this JSON shape (fill with real content about me based on what you already know; mark uncertainties honestly; never invent facts):

\`\`\`json CROXANE_PASSPORT
{
  "version": "1",
  "source_ai": "ChatGPT",
  "portrait_spec": {
    "title": "short symbolic title",
    "summary": "1-2 sentences describing the symbolic portrait meaning",
    "palette": [
      { "color": "#0a0a0a", "reason": "why this color fits" },
      { "color": "#c9a227", "reason": "why this color fits" }
    ],
    "form_language": "core shape language, e.g. sharp angular fragments, flowing curves",
    "texture": "material feeling, e.g. crystalline, liquid metal, woven fiber",
    "motif": "one recurring element tied to current work or focus",
    "mood": "one sentence overall mood",
    "motifs": ["optional legacy motif1", "motif2"]
  },
  "discoveries": [
    "Strong personalized discovery 1",
    "Strong personalized discovery 2",
    "Strong personalized discovery 3"
  ],
  "seeking": [
    {
      "kind": "cofounder",
      "content": "what I need from this person, tied to current work"
    }
  ],
  "offering": [
    {
      "kind": "skill",
      "content": "what I can actually offer someone else right now"
    }
  ],
  "items": [
    {
      "category": "projects",
      "content": "...",
      "status": "CURRENT",
      "importance": 5,
      "confidence": 4,
      "privacy_level": "PUBLIC_SAFE",
      "social_relevance": 5
    }
  ]
}
\`\`\`

Allowed category values:
projects, questions, goals, current_interests, seeking, offering, skills,
people_worth_meeting, stuck, long_term_interests, social_style, traits, values,
behavioral_patterns, attention_filter, representation, privacy, uncertainties,
discoveries, other

Allowed seeking/offering kind values: cofounder, customer, hire, advisor, peer, skill, intro, other
Allowed status: CURRENT, RECURRING, EMERGING, PARKED, HISTORICAL
Allowed privacy_level: PUBLIC_SAFE, DISCOVERABLE, PRIVATE, UNCERTAIN
importance / confidence / social_relevance: integers 1-5
source_ai: ChatGPT, Claude, Gemini, or Other

Privacy rule: telling you something does NOT mean it is PUBLIC_SAFE.
Default uncertain or personal-but-appropriate material to UNCERTAIN or PRIVATE.
Only mark PUBLIC_SAFE what is suitable for a public profile.
DISCOVERABLE may help matching later but should not be shown publicly.
PRIVATE is for how my Croxane should be careful socially — never for secrets or sensitive data.

Include at least:
- what I am building now (projects) and what is stuck
- seeking (who I need: cofounder / customer / hire / advisor / peer)
- offering (what I can give)
- 3 discoveries (also ok as discoveries category items)
- portrait_spec
- representation instructions for how my Croxane should speak socially (not as me)

Be specific. Name the actual product, problem, and next step. Avoid generic corporate AI language.`;
