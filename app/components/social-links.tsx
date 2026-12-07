const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61579471440722", path: "M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.095 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.931-1.956 1.887v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.095 24 18.1 24 12.073Z" },
  { label: "X (Twitter)", href: "https://x.com/Stackaura_", path: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.47l8.6-9.835L0 1.154h7.594l5.243 6.932 6.064-6.933Zm-1.29 19.49h2.039L6.487 3.24H4.3l13.31 17.403Z" },
  { label: "Instagram", href: "https://www.instagram.com/stackaura/", path: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z", outline: true },
] as const;

const whatsappPath = "M20.5 3.5A11.8 11.8 0 0 0 12.1 0C5.5 0 .1 5.4.1 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6a12 12 0 0 0 5.9 1.5c6.6 0 11.9-5.4 11.9-12 0-3.2-1.2-6.2-3.5-8.4ZM12.1 22a10 10 0 0 1-5.1-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a10 10 0 1 1 8.4 4.6Zm5.5-7.5c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.2 8.2 0 0 1-2.4-1.5 9 9 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.6l.5-.6.3-.5c.1-.2 0-.4 0-.6l-1-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.6s1.1 3 1.3 3.2c.1.2 2.2 3.4 5.3 4.7.7.3 1.3.5 1.8.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2.1-1.5.2-.7.2-1.4.2-1.5-.1-.2-.3-.3-.6-.5Z";

export default function SocialLinks() {
  const links = [...socialLinks, { label: "WhatsApp Business", href: "https://wa.me/27689030889", path: whatsappPath }];

  return (
    <nav aria-label="Stackaura social media" className="flex items-center gap-2">
      {links.map((link) => (
        <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} (opens in a new tab)`} title={link.label} className="inline-flex size-11 items-center justify-center rounded-full border border-[#37574e] text-[#9fb5ad] transition hover:border-[#c5f273] hover:bg-[#c5f273]/10 hover:text-[#c5f273] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c5f273]">
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill={'outline' in link ? "none" : "currentColor"} stroke={'outline' in link ? "currentColor" : undefined} strokeWidth={'outline' in link ? 2 : undefined}>
            <path d={link.path} />
            {link.label === "Instagram" && <><circle cx="12" cy="12" r="4" /><circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" /></>}
          </svg>
        </a>
      ))}
    </nav>
  );
}
