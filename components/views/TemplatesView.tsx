"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { getApp } from "@/lib/zaps/apps";
import { TEMPLATES } from "@/lib/zaps/seed";
import { Chips, SearchBox, EASE } from "../ui/ui";
import { Empty, TemplateCard } from "./shared";

const CATEGORIES = ["All", ...new Set(TEMPLATES.map((t) => t.category))];

export function TemplatesView() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const q = query.trim().toLowerCase();
  const shown = TEMPLATES.filter((t) => category === "All" || t.category === category).filter(
    (t) => !q || [t.name, t.description, ...t.steps.map((s) => getApp(s.app)?.name ?? "")].some((x) => x.toLowerCase().includes(q)),
  );
  return (
    <div className="page">
      <h1 className="page-title">Templates</h1>
      <p className="mt-1 text-base text-muted">Pick a ready-made Zap, try it, then make it yours.</p>
      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchBox value={query} onChange={setQuery} label="Search templates or apps" />
        <Chips label="Category" value={category} onChange={setCategory} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
      </div>
      {shown.length === 0 && <Empty title="No templates found" onClear={() => (setQuery(""), setCategory("All"))}>Try another word or category.</Empty>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((t) => (
            <motion.div key={t.id} layout="position" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={EASE} className="flex min-w-0 *:flex-1">
              <TemplateCard template={t} heading="h2" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
