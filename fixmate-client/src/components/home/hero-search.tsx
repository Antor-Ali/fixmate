"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";

const quickSearches = ["Air Conditioner", "Refrigerator", "Washing Machine", "Laptop"];

export function HeroSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    router.push(value ? `/services?search=${encodeURIComponent(value)}` : "/services");
  };

  return (
    <div className="w-full max-w-xl">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 rounded-2xl border border-white/70 bg-white/95 p-2 shadow-xl shadow-teal-950/10 backdrop-blur sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="What needs fixing? Try “washing machine”"
            className="border-0 bg-transparent pl-10 shadow-none focus:ring-0"
            aria-label="Search repair services"
            maxLength={100}
          />
        </div>
        <Button type="submit" className="shrink-0 sm:px-6">
          Find a technician
        </Button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="font-semibold text-slate-600">Popular:</span>
        {quickSearches.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => router.push(`/services?category=${encodeURIComponent(item)}`)}
            className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 font-medium text-slate-600 transition hover:border-teal-300 hover:text-teal-700"
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
