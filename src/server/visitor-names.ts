const ADJECTIVES = [
  "Amber", "Brisk", "Cedar", "Coral", "Dusky", "Fern", "Golden", "Hazel", "Indigo", "Juniper",
  "Lunar", "Maple", "Misty", "Olive", "Quartz", "Rustic", "Saffron", "Silver", "Sunny", "Willow",
];
const ANIMALS = [
  "Badger", "Crane", "Dolphin", "Falcon", "Fox", "Gecko", "Heron", "Ibex", "Koala", "Lynx",
  "Marten", "Otter", "Owl", "Panda", "Puffin", "Robin", "Seal", "Swift", "Tiger", "Wren",
];

/** Friendly, stable pseudonym for an anonymous visitor, derived from any random hex/base64 seed. */
export function visitorDisplayName(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619) >>> 0;
  return `${ADJECTIVES[hash % ADJECTIVES.length]} ${ANIMALS[(hash >>> 8) % ANIMALS.length]}`;
}
