import tamil from "./translations.js";
const interpolate = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => Object.hasOwn(values, key) ? String(values[key]) : all);
const patterns = Object.entries(tamil).filter(([key]) => /\{\w+\}/.test(key) && /[A-Za-z]{3,}/.test(key.replace(/\{\w+\}/g, ""))).map(([key, translated]) => {
  const names = [];
  const escaped = key.split(/(\{\w+\})/g).map(part => /^\{\w+\}$/.test(part)
    ? (names.push(part.slice(1, -1)), "(.+?)") : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("");
  return { pattern: new RegExp(`^${escaped}$`, "s"), names, translated };
});
export function createTranslator(language = "en") {
  return (value, values = {}) => {
    if (typeof value !== "string") return value;
    if (language !== "ta") return interpolate(value, values);
    if (Object.hasOwn(tamil, value)) return interpolate(tamil[value], values);
    for (const { pattern, names, translated } of patterns) {
      const match = value.match(pattern);
      if (match) return interpolate(translated, Object.fromEntries(names.map((name, i) => [name, match[i + 1]])));
    }
    return interpolate(value, values);
  };
}
