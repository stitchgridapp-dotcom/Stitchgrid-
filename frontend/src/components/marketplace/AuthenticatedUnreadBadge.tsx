"use client";

import { useNotifications } from "@/hooks/useNotifications";

export default function AuthenticatedUnreadBadge() {
  const { unreadCount } = useNotifications();
  if (unreadCount <= 0) return null;
  return (
    <span
      className="absolute -top-1.5 -right-2.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-[1.5px] border-white bg-[#D68B0E] px-1 text-[9.5px] font-extrabold leading-none text-white"
      aria-label={`${unreadCount} unread notifications`}
    >
      {unreadCount > 99 ? "99+" : unreadCount}
    </span>
  );
}
