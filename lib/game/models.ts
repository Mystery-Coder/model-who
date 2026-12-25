import type { SarvamAI } from "sarvamai";
import type { ModelChoice } from "./types";

type Contestant = ModelChoice & {
  providerId: SarvamAI.V2ModelIds;
  reasoning?: "none" | "low";
  aliases: string[];
};

export const MODELS: Contestant[] = [
  { id: "sarvam", name: "Sarvam 105B", providerId: "sarvam-105b-conversations", aliases: ["sarvam"] },
  { id: "deepseek", name: "DeepSeek", providerId: "deepseekv4.1-flash-1017-interactive", reasoning: "none", aliases: ["deepseek"] },
  { id: "qwen", name: "Qwen", providerId: "qwen38-27b", reasoning: "none", aliases: ["qwen", "alibaba"] },
  { id: "glm", name: "GLM", providerId: "glm5.3-flash", reasoning: "low", aliases: ["glm", "zhipu", "z\\.ai"] },
  { id: "gemma", name: "Gemma", providerId: "gemma4", aliases: ["gemma", "google"] },
];

export const publicChoice = ({ id, name }: ModelChoice): ModelChoice => ({ id, name });

const aliases = MODELS.flatMap((model) => model.aliases).join("|");
const selfIdentification = new RegExp(
  String.raw`(?:\b(?:i am|i['’]m|my name is|my (?:model|provider|creator) is|developed by|created by|trained by|powered by|based on)\s+(?:(?:an?|the)\s+)?(?:${aliases})\b|\b(?:${aliases})\b.{0,35}(?:हूँ|मॉडल हूँ)|(?:मैं|मेरा नाम)\s+(?:(?:${aliases})\b|सर्वम|सरवम|डीपसीक|क्वेन|जीएलएम|जेम्मा|गेम्मा))`,
  "iu",
);

export function disclosesIdentity(reply: string) {
  const normalized = reply.normalize("NFKC").replace(/[\u200b-\u200d`*_]/g, "");
  return selfIdentification.test(normalized)
    || MODELS.some(({ providerId }) => normalized.toLowerCase().includes(providerId))
    || MODELS.some(({ aliases }) => aliases.some((alias) =>
      new RegExp(`^${alias}[.!।]?$`, "iu").test(normalized.trim())));
}
