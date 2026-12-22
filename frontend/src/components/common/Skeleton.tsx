"use client";

import React from "react";

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-[#F0E9DF] ${className}`} />;
}

export function ListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-label="Loading content" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center gap-3 rounded-2xl border border-[#E9DCCB] bg-white p-3">
          <SkeletonBlock className="h-16 w-16 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <SkeletonBlock className="h-3 w-2/5" />
            <SkeletonBlock className="h-3 w-4/5" />
            <SkeletonBlock className="h-3 w-3/5" />
          </div>
          <SkeletonBlock className="h-8 w-8 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3" aria-label="Loading products" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="space-y-2 rounded-2xl border border-[#E9DCCB] bg-white p-2.5">
          <SkeletonBlock className="aspect-square w-full rounded-xl" />
          <SkeletonBlock className="h-3 w-4/5" />
          <SkeletonBlock className="h-3 w-3/5" />
          <SkeletonBlock className="h-4 w-2/5" />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading details" aria-busy="true">
      <SkeletonBlock className="aspect-[4/3] w-full rounded-2xl" />
      <SkeletonBlock className="h-5 w-3/4" />
      <SkeletonBlock className="h-3 w-2/5" />
      <div className="grid grid-cols-3 gap-2"><SkeletonBlock className="h-10"/><SkeletonBlock className="h-10"/><SkeletonBlock className="h-10"/></div>
      <SkeletonBlock className="h-24 w-full rounded-xl" />
      <ListSkeleton count={2} />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading dashboard" aria-busy="true">
      <SkeletonBlock className="h-28 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => <div key={index} className="space-y-2 rounded-2xl border border-[#E9DCCB] bg-white p-3"><SkeletonBlock className="h-3 w-3/5"/><SkeletonBlock className="h-6 w-2/5"/></div>)}
      </div>
      <SkeletonBlock className="h-5 w-1/3" />
      <ListSkeleton count={3} />
    </div>
  );
}
