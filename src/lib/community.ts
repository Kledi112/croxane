export const COMMUNITY_SLUGS = [
  "founders",
  "creators",
  "professionals",
  "builders",
  "personal",
] as const;

export type CommunitySlug = (typeof COMMUNITY_SLUGS)[number];

export const COMMUNITY_PAGES: Record<
  CommunitySlug,
  {
    label: string;
    title: string;
    body: string;
    prompts: string[];
  }
> = {
  founders: {
    label: "Founders",
    title: "Explore the network around your idea.",
    body: "Bring a project into Croxane, then look for similar work, complementary skills, collaborators, early users — and overlaps or underrepresented areas in the network.",
    prompts: [
      "Who is building something similar to this?",
      "Show me projects approaching this problem differently.",
      "Who should I talk to about this idea?",
      "Who in the network could help with this project?",
    ],
  },
  creators: {
    label: "Creators",
    title: "Be discovered for what you're creating now.",
    body: "Tell AI what you create, what you're covering, collaborations you're open to — and what you want to be found for.",
    prompts: [
      "Find creators covering AI video who are open to testing new products.",
      "Who is creating around consumer AI right now?",
    ],
  },
  professionals: {
    label: "Professionals",
    title: "Be discovered for more than your CV.",
    body: "Expertise plus current context and intent — what you're learning, what opportunities interest you, who you want to meet.",
    prompts: [
      "Find someone experienced in consumer research who is currently exploring AI products.",
    ],
  },
  builders: {
    label: "Builders",
    title: "Connect what you know with what you want to build next.",
    body: "Existing work can be evidence. Croxane adds what you're interested in now, projects you're exploring, and what you're open to joining.",
    prompts: [
      "Find developers interested in joining an early-stage AI project.",
      "Who has complementary skills for this build?",
    ],
  },
  personal: {
    label: "Personal",
    title: "Not every connection has to be about work.",
    body: "Photography, travel, books, sports, learning, local life — interests you want to be discoverable for.",
    prompts: [
      "Find people near me interested in photography and weekend trips.",
    ],
  },
};

export function isCommunitySlug(value: string): value is CommunitySlug {
  return (COMMUNITY_SLUGS as readonly string[]).includes(value);
}
