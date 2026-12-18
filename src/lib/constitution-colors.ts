export function getConstitutionBadgeClass(constitution?: string | null): string {
  const key = (constitution || "").trim().toLowerCase();
  if (key.includes("individual")) {
    return "bg-slate-100 text-slate-700 border-slate-200";
  }
  if (key.includes("proprietor")) {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  if (key.includes("partnership")) {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (key.includes("llp")) {
    return "bg-indigo-50 text-indigo-800 border-indigo-200";
  }
  if (key.includes("private")) {
    return "bg-violet-50 text-violet-800 border-violet-200";
  }
  if (key.includes("public")) {
    return "bg-cyan-50 text-cyan-800 border-cyan-200";
  }
  if (key.includes("huf")) {
    return "bg-rose-50 text-rose-800 border-rose-200";
  }
  if (key.includes("trust") || key.includes("society") || key.includes("aop")) {
    return "bg-orange-50 text-orange-800 border-orange-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export function getConstitutionCardClass(constitution?: string | null): string {
  const key = (constitution || "").trim().toLowerCase();
  if (key.includes("individual")) {
    return "bg-violet-50/70 border-violet-200";
  }
  if (key.includes("proprietor")) {
    return "bg-amber-50/70 border-amber-200";
  }
  if (key.includes("partnership")) {
    return "bg-emerald-50/70 border-emerald-200";
  }
  if (key.includes("llp")) {
    return "bg-indigo-50/70 border-indigo-200";
  }
  if (key.includes("private")) {
    return "bg-sky-50/70 border-sky-200";
  }
  if (key.includes("public")) {
    return "bg-cyan-50/70 border-cyan-200";
  }
  if (key.includes("huf")) {
    return "bg-rose-50/70 border-rose-200";
  }
  if (key.includes("trust") || key.includes("society") || key.includes("aop")) {
    return "bg-orange-50/70 border-orange-200";
  }
  return "bg-white border-slate-300";
}
