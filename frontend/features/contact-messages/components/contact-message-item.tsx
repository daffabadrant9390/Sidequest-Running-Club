"use client";

import { Archive, Check, Mail, MessageCircle, Undo2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  getTopicLabel,
  type ContactMessage,
  type ContactMessageStatus,
} from "../api/contact-message-schemas";

const STATUS_LABELS = { new: "New", read: "Read", archived: "Archived" } as const;
const STATUS_TONES = { new: "accent", read: "neutral", archived: "neutral" } as const;

/** A way to answer, built from what the sender typed: an email address or a phone number. */
function buildReplyLink(contact: string): { href: string; label: string; isEmail: boolean } | null {
  const trimmedContact = contact.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedContact)) {
    return { href: `mailto:${trimmedContact}`, label: "Reply by email", isEmail: true };
  }
  const digits = trimmedContact.replace(/[\s()-]/g, "");
  if (/^(\+62|62|0)8\d{7,12}$/.test(digits)) {
    const internationalNumber = digits.replace(/^\+/, "").replace(/^0/, "62");
    return {
      href: `https://wa.me/${internationalNumber}`,
      label: "Reply on WhatsApp",
      isEmail: false,
    };
  }
  return null;
}

function formatReceivedAt(createdAt: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(createdAt));
}

interface ContactMessageItemProps {
  message: ContactMessage;
  isBusy: boolean;
  onChangeStatus: (message: ContactMessage, status: ContactMessageStatus) => void;
}

export function ContactMessageItem({ message, isBusy, onChangeStatus }: ContactMessageItemProps) {
  const replyLink = buildReplyLink(message.contact);

  return (
    <li className="flex flex-col gap-3 rounded-(--radius-card) border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-heading text-lg uppercase">{message.name}</h2>
        <Badge tone={STATUS_TONES[message.status]}>{STATUS_LABELS[message.status]}</Badge>
        <Badge>{getTopicLabel(message.topic)}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        {message.contact} · {formatReceivedAt(message.createdAt)}
      </p>
      <p className="whitespace-pre-wrap">{message.message}</p>
      <div className="flex flex-wrap gap-2">
        {replyLink ? (
          <Button variant="info" size="small" renderAsChild>
            <a href={replyLink.href} target="_blank" rel="noopener noreferrer">
              {replyLink.isEmail ? (
                <Mail aria-hidden="true" className="size-4" />
              ) : (
                <MessageCircle aria-hidden="true" className="size-4" />
              )}
              {replyLink.label}
            </a>
          </Button>
        ) : null}
        {message.status === "new" ? (
          <Button
            variant="success"
            size="small"
            disabled={isBusy}
            aria-label={`Mark message from ${message.name} as read`}
            onClick={() => onChangeStatus(message, "read")}
          >
            <Check aria-hidden="true" className="size-4" />
            Mark as read
          </Button>
        ) : null}
        {message.status !== "archived" ? (
          <Button
            variant="secondary"
            size="small"
            disabled={isBusy}
            aria-label={`Archive message from ${message.name}`}
            onClick={() => onChangeStatus(message, "archived")}
          >
            <Archive aria-hidden="true" className="size-4" />
            Archive
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="small"
            disabled={isBusy}
            aria-label={`Restore message from ${message.name}`}
            onClick={() => onChangeStatus(message, "read")}
          >
            <Undo2 aria-hidden="true" className="size-4" />
            Restore
          </Button>
        )}
      </div>
    </li>
  );
}
