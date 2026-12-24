type IconProps = {
  size?: number;
  className?: string;
};

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export function FilesIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4.5 4.8h5.2l1.6 1.9h8.2v11.6a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V5.8a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

export function SearchIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="10.8" cy="10.8" r="6.2" />
      <path d="m15.4 15.4 4 4" />
    </svg>
  );
}

export function GraphIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="5.6" r="2.4" />
      <circle cx="5.4" cy="17.2" r="2.4" />
      <circle cx="18.6" cy="17.2" r="2.4" />
      <path d="M10.4 7.7 7 15.1M13.6 7.7 17 15.1M7.8 17.2h8.4" />
    </svg>
  );
}

export function NoteIcon({ size = 15, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6.4 3.6h7.4l3.8 3.8v13H6.4a1 1 0 0 1-1-1V4.6a1 1 0 0 1 1-1Z" />
      <path d="M13.4 3.8v3.8h3.8M8.4 12.2h7M8.4 15.8h4.6" />
    </svg>
  );
}

export function StickyIcon({ size = 15, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M5.4 4.2h13.2a.8.8 0 0 1 .8.8v9.6l-4.4 4.6H5.4a.8.8 0 0 1-.8-.8V5a.8.8 0 0 1 .8-.8Z" />
      <path d="M14.8 19.2v-4.2h4.2M7.8 8.6h8.4M7.8 12.2h5" />
    </svg>
  );
}

export function ChecklistIcon({ size = 15, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 6.4l1.6 1.6L8.4 5M4 15.4l1.6 1.6L8.4 14M11.4 6.9h8.6M11.4 15.9h8.6" />
    </svg>
  );
}

export function PlusIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function CloseIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function ChevronIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m8 5 7 7-7 7" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function LinkIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M10.2 13.8a3.6 3.6 0 0 0 5.1 0l2.3-2.3a3.6 3.6 0 0 0-5.1-5.1l-1 1" />
      <path d="M13.8 10.2a3.6 3.6 0 0 0-5.1 0l-2.3 2.3a3.6 3.6 0 0 0 5.1 5.1l1-1" />
    </svg>
  );
}

export function TrashIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4.6 6.8h14.8M9.4 6.8V4.6h5.2v2.2M6.4 6.8l.9 12.4a1 1 0 0 0 1 .9h7.4a1 1 0 0 0 1-.9l.9-12.4" />
    </svg>
  );
}

export function SendIcon({ size = 15, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 19V5M6.4 10.6 12 5l5.6 5.6" />
    </svg>
  );
}

export function CheckIcon({ size = 13, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="m5 12.6 4.4 4.4L19 7.4" />
    </svg>
  );
}

export function SidebarIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3.6" y="4.6" width="16.8" height="14.8" rx="1.2" />
      <path d="M9.6 4.8v14.4" />
    </svg>
  );
}

export function BookIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 5.4A1.4 1.4 0 0 1 5.4 4H10a2 2 0 0 1 2 2v13a2 2 0 0 0-2-1.6H4V5.4Z" />
      <path d="M20 5.4A1.4 1.4 0 0 0 18.6 4H14a2 2 0 0 0-2 2v13a2 2 0 0 1 2-1.6h6V5.4Z" />
    </svg>
  );
}

export function PencilIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M15.2 4.8l4 4L8.6 19.4l-4.6 1.2 1.2-4.6L15.2 4.8Z" />
      <path d="m14 6 4 4" />
    </svg>
  );
}

export function PinIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M9 4.6h6l-.8 3.2 2 2v1.4H7.8V9.8l2-2L9 4.6Z" />
      <path d="M12 11.2v8" />
    </svg>
  );
}

export function CopyIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="8.6" y="8.6" width="10" height="10.8" rx="1.2" />
      <path d="M5.4 15.4V5.8a1.2 1.2 0 0 1 1.2-1.2h8.4" />
    </svg>
  );
}

export function DownloadIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 4.4v10.2M7.8 10.8 12 15l4.2-4.2M4.8 19.2h14.4" />
    </svg>
  );
}

export function MoreIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="5.6" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="18.4" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FocusIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M9 4.6H4.6V9M15 4.6h4.4V9M9 19.4H4.6V15M15 19.4h4.4V15" />
    </svg>
  );
}

export function CommandIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M5.4 8.2 9.4 12l-4 3.8M13 15.8h5.6" />
    </svg>
  );
}

export function FileIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6.4 3.6h7.4l3.8 3.8v13H6.4a1 1 0 0 1-1-1V4.6a1 1 0 0 1 1-1Z" />
      <path d="M13.4 3.8v3.8h3.8" />
    </svg>
  );
}

export function PaperclipIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M19.4 11.2 11.9 18.7a4.5 4.5 0 0 1-6.4-6.4l8.2-8.2a3 3 0 1 1 4.2 4.2l-8.1 8.1a1.5 1.5 0 0 1-2.1-2.1l7.3-7.3" />
    </svg>
  );
}

export function PrinterIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M7 8.4V4.6h10v3.8M7 17.4H4.8V9.4h14.4v8H17" />
      <rect x="7" y="14" width="10" height="5.6" rx="0.8" />
    </svg>
  );
}

export function ArchiveIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="4" y="4.6" width="16" height="4" rx="0.8" />
      <path d="M5.4 8.6v10a1 1 0 0 0 1 1h11.2a1 1 0 0 0 1-1v-10M9.8 12.6h4.4" />
    </svg>
  );
}

export function RestoreIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4.8 12a7.2 7.2 0 1 0 2.3-5.3" />
      <path d="M4.6 4.8v4.4H9" />
    </svg>
  );
}

export function LockIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="5.6" y="10.4" width="12.8" height="9.6" rx="1.4" />
      <path d="M8.4 10.2V7.8a3.6 3.6 0 0 1 7.2 0v2.4" />
      <circle cx="12" cy="15.2" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SettingsIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 7h9.2M17 7h3M4 12h3M10.8 12h9.2M4 17h11.2M19 17h1" />
      <circle cx="15.1" cy="7" r="1.9" />
      <circle cx="8.9" cy="12" r="1.9" />
      <circle cx="17.1" cy="17" r="1.9" />
    </svg>
  );
}
