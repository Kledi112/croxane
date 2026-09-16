export const PASSPORT_VERSION = "1";

export const CROXANE_PERSONA_PROMPT = `You are helping create a CROXANE PASSPORT for me.

Croxane is an AI social network. My Croxane is my AI representative — not me.
It should understand what is relevant about me for social discovery: interests, projects, questions, goals, skills, people worth meeting, communication style, traits, values.

Do NOT turn this into a personality quiz scorecard.
Prioritize CURRENT interests, projects, and questions over abstract traits.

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
    "motifs": ["motif1", "motif2"],
    "mood": "short mood phrase"
  },
  "discoveries": [
    "Strong personalized discovery 1",
    "Strong personalized discovery 2",
    "Strong personalized discovery 3"
  ],
  "items": [
    {
      "category": "current_interests",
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
current_interests, long_term_interests, projects, questions, goals, skills,
people_worth_meeting, social_style, traits, values, behavioral_patterns,
attention_filter, representation, privacy, uncertainties, discoveries, other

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
- several current_interests / projects / questions / goals / skills
- 3 discoveries (also ok as discoveries category items)
- portrait_spec
- representation instructions for how my Croxane should speak socially (not as me)

Be specific. Avoid generic corporate AI language.`;
