// 本文中の Unicode 絵文字を <fluent-emoji>（animated-fluent-emojis）へ置き換える remark プラグイン。
// 変換できたものだけを HTML ノードにし、残りは本文のテキストのまま残す。
import emojiMap from "../data/animated-emoji-map.js";

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const TONE = /[\u{1F3FB}-\u{1F3FF}]/gu;
const norm = (s) => s.replace(/\uFE0F/gu, "");

const lookup = (text) => {
  const entry = emojiMap.emojis[norm(text)];
  if (!entry) return undefined;
  // 異体字セレクタ必須の絵文字（❤ など）は、素の文字なら変換しない
  if (entry.vs16 && !text.includes("\uFE0F")) return undefined;
  return entry;
};

const resolve = (grapheme) => {
  const direct = lookup(grapheme);
  if (direct) return { id: direct.id };

  const tones = grapheme.match(TONE);
  if (!tones) return null;

  const base = emojiMap.emojis[norm(grapheme.replace(TONE, ""))];
  if (!base || !base.diverseId) return null;

  // 複数種類の肌色が混ざる場合は、肌色指定なしの多様体を使う
  if (new Set(tones).size > 1) return { id: base.diverseId };

  const tone = emojiMap.tones[tones[0].codePointAt(0) - 0x1f3fb];
  return tone ? { id: base.diverseId, skinTone: tone } : { id: base.diverseId };
};

const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const toHtml = ({ id, skinTone }, grapheme) =>
  `<fluent-emoji id="${escape(id)}" size="1.25em" alt="${escape(grapheme)}"` +
  (skinTone ? ` skin-tone="${skinTone}"` : "") +
  `><span slot="fallback">${escape(grapheme)}</span></fluent-emoji>`;

const splitText = (value) => {
  let parts = null;
  let last = 0;

  for (const segment of segmenter.segment(value)) {
    const hit = resolve(segment.segment);
    if (!hit) continue;
    parts ??= [];
    if (segment.index > last) parts.push({ type: "text", value: value.slice(last, segment.index) });
    parts.push({ type: "html", value: toHtml(hit, segment.segment) });
    last = segment.index + segment.segment.length;
  }

  if (!parts) return null;
  if (last < value.length) parts.push({ type: "text", value: value.slice(last) });
  return parts;
};

// inlineCode / code / html は children も text ノードも持たないので、ここには入らない
const visitArrays = (nodes) => {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.type === "text") {
      const parts = splitText(node.value);
      if (!parts) continue;
      nodes.splice(i, 1, ...parts);
      i += parts.length - 1;
    } else if (Array.isArray(node.children)) {
      visitArrays(node.children);
    }
  }
};

export function remarkAnimatedEmoji() {
  return (tree) => {
    visitArrays(tree.children);
  };
}
