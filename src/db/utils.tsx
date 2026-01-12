const ICON_MAP: Record<string, string> = {
  "（エナジー）": "/icons/energy.png",
  "(エナジー)": "/icons/energy.png",
  "[E]": "/icons/energy.png",
};

export const formatText = (text: string) => {
  if (!text) return "";
  const pattern = new RegExp(
    `(${Object.keys(ICON_MAP).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'g'
  );
  const parts = text.split(pattern);
  return parts.map((part, index) => {
    if (ICON_MAP[part]) {
      return <img key={index} src={ICON_MAP[part]} alt={part} style={{ height: "1em", verticalAlign: "middle" }} />;
    }
    return part;
  });
};